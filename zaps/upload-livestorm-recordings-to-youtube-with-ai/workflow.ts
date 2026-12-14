import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  DESCRIPTION_FOOTER,
  DESCRIPTION_INSTRUCTIONS,
  MIN_MINUTES,
  PROCESSING_WAIT_MINUTES,
  RECORDING_CHECK_MINUTES,
  RECORDING_CHECKS,
  SLACK_USER_ID,
  YOUTUBE_PRIVACY,
} from "./config.ts";

const sdk = createZapierSdk();

const LIVESTORM = "https://api.livestorm.co/v1";

// The session as Livestorm's "Session Ended" trigger delivers it. Livestorm nests some fields under
// `attributes` and `relationships`, so every field but the session id is optional.
const InputSchema = z
  .object({
    id: z.string().optional(),
    session_id: z.string().optional(),
    event_id: z.string().optional(),
    attributes: z.record(z.string(), z.unknown()).optional(),
  })
  .loose();

type Rec = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => Number(v) || 0;
const attrs = (item: unknown): Rec =>
  ((item as Rec)?.attributes as Rec) ?? (item as Rec) ?? {};

async function livestorm(path: string): Promise<Rec> {
  const response = await sdk.fetch(`${LIVESTORM}${path}`, {
    connection: "livestorm",
  });
  if (!response.ok) {
    throw new Error(`Livestorm returned ${response.status} for ${path}`);
  }
  const body = (await response.json()) as Rec;
  return (body.data as Rec) ?? body;
}

// YouTube rejects < and > in titles and descriptions.
const youtubeSafe = (text: string) => text.replace(/[<>]/g, "");

function plainText(html: string): string {
  return html
    .replace(/<\/(p|div|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const workflow = defineDurable(
  "upload-livestorm-recordings-to-youtube-with-ai",
  async (ctx, rawInput) => {
    const raw = (
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput
    ) as Rec;
    // Some Livestorm payloads wrap the session in `data`.
    const input = InputSchema.parse(
      raw?.data && typeof raw.data === "object" && !Array.isArray(raw.data)
        ? raw.data
        : raw,
    );
    const sessionId = input.session_id ?? input.id ?? str(input.attributes?.id);
    if (!sessionId) {
      return { skipped: true, reason: "no-session-id" };
    }

    const session = await ctx.step("read-session", async () => {
      const s = attrs(await livestorm(`/sessions/${sessionId}`));
      const fromTrigger =
        str(input.event_id) ||
        str(input.attributes?.event_id) ||
        str((input.event as Rec | undefined)?.id);
      return {
        eventId: fromTrigger || str(s.event_id),
        attendees: num(s.attendees_count),
        seconds: num(s.duration),
      };
    });

    // A session nobody attended, or a short one, is a rehearsal or a test.
    if (
      session.attendees === 0 ||
      (session.seconds > 0 && session.seconds < MIN_MINUTES * 60)
    ) {
      return { skipped: true, reason: "rehearsal", sessionId, ...session };
    }

    if (PROCESSING_WAIT_MINUTES > 0) {
      await ctx.wait("wait-for-processing", PROCESSING_WAIT_MINUTES * 60);
    }

    const recording = await ctx.step({
      name: "find-recording",
      maxAttempts: RECORDING_CHECKS,
      retryDelaySeconds: RECORDING_CHECK_MINUTES * 60,
      run: async () => {
        const list = await livestorm(`/sessions/${sessionId}/recordings`);
        const items = Array.isArray(list) ? list : [];
        const video = items
          .map(attrs)
          .find(
            (r) => str(r.file_type) === "video" && /^https?:/.test(str(r.url)),
          );
        if (!video) {
          throw new Error(
            `Livestorm has no video for session ${sessionId} yet`,
          );
        }
        return {
          url: str(video.url),
          mb: Math.round(num(video.file_size) / 1e6),
        };
      },
    });

    const event = await ctx.step("read-event", async () => {
      const e = attrs(await livestorm(`/events/${session.eventId}`));
      return {
        title: youtubeSafe(str(e.title)).slice(0, 100) || "Webinar recording",
        copy: plainText(str(e.description)).slice(0, 6000),
      };
    });

    const written = await ctx.step("write-description", async () => {
      if (!event.copy) {
        return { description: event.title, tags: [] as string[] };
      }
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: DESCRIPTION_INSTRUCTIONS,
          inputFields: { title: event.title, registration_copy: event.copy },
          includeWorkflowData: false,
          outputFields: [
            { name: "description", type: "text", isRequired: true },
            { name: "tags", type: "text", isRequired: true },
          ],
        },
      });
      const out = (result.data[0] ?? {}) as Rec;
      const tags = str(out.tags)
        .split(",")
        .map((t) => t.replace(/[#"']/g, "").trim().toLowerCase())
        .filter((t) => t && t.length <= 30)
        .slice(0, 10);
      return { description: str(out.description) || event.title, tags };
    });

    const description = youtubeSafe(
      [written.description, DESCRIPTION_FOOTER.trim()]
        .filter(Boolean)
        .join("\n\n"),
    ).slice(0, 4900);

    // One attempt only: a retry after YouTube accepted the file would upload the video twice.
    const upload = await ctx.step({
      name: "upload-to-youtube",
      maxAttempts: 1,
      run: async () => {
        const result = await sdk.runAction({
          appKey: "youtube",
          actionType: "write",
          actionKey: "upload_video",
          connection: "youtube",
          timeoutSeconds: 900,
          inputs: {
            video: recording.url,
            title: event.title,
            description,
            tags: written.tags,
            privacy_status: YOUTUBE_PRIVACY,
            made_for_kids: "false",
            notify_subscribers: "false",
          },
        });
        const video = (result.data[0] ?? {}) as Rec;
        const id = str(video.id);
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
          throw new Error(
            `YouTube didn't return a video id: ${JSON.stringify(video).slice(0, 200)}`,
          );
        }
        return { id };
      },
    });

    const url = `https://youtu.be/${upload.id}`;
    await ctx.step("dm-link", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "direct_message",
        connection: "slack",
        inputs: {
          channel: SLACK_USER_ID,
          text: `*${event.title}* is on YouTube (${YOUTUBE_PRIVACY}): ${url}\nCheck the video and its description, then make it public in YouTube Studio when it's ready.`,
          as_bot: "yes",
          username: BOT_NAME,
          add_edit_link: "no",
        },
      }),
    );

    return {
      sessionId,
      videoId: upload.id,
      url,
      mb: recording.mb,
      tags: written.tags,
    };
  },
);

export default workflow;
