import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  SENDER_COMPANY,
  BRAND_GUIDANCE,
  SYNTHESIA_WORKSPACE_ID,
  SPREADSHEET_ID,
  WORKSHEET_ID,
  VIDEO_LANGUAGE,
  STATUS_CHECK_SECONDS,
  MAX_STATUS_CHECKS,
  PUBLISH_CHECK_SECONDS,
  MAX_PUBLISH_CHECKS,
} from "./config.ts";

const sdk = createZapierSdk();

// The form's question names for each answer. Question names differ per form, so match them to the form's real questions.
const QUESTIONS = {
  type: "Video type",
  company: "Company",
  firstName: "First name",
  meetingWhen: "Meeting date and time",
  agendaPoints: "Agenda points",
  context: "Context",
  requesterEmail: "Your email",
};

type Answers = Record<keyof typeof QUESTIONS, string>;

// One entry per choice on the form's video type question. The labels must match the form's choices exactly,
// since a request is matched to its brief by label and an unmatched label is skipped rather than guessed.
const VIDEO_TYPES: Record<
  string,
  { required: (keyof Answers)[]; brief: (a: Answers) => string }
> = {
  "Meeting invite": {
    required: ["firstName", "company", "context"],
    brief: (a) =>
      `Create a 30 to 45 second video from the ${SENDER_COMPANY} team inviting ${a.firstName} at ${a.company} to a meeting. Context: ${a.context}. End with one clear next step: reply to book a time.`,
  },
  "Meeting agenda": {
    required: ["firstName", "company", "meetingWhen", "agendaPoints"],
    brief: (a) =>
      `Create a 45 to 60 second video from the ${SENDER_COMPANY} team for ${a.firstName} at ${a.company} sharing the agenda for our meeting on ${a.meetingWhen}. Agenda points: ${a.agendaPoints}. Clear and structured. End by inviting them to add anything they would like to cover.`,
  },
  "Meeting reminder": {
    required: ["firstName", "company", "meetingWhen", "context"],
    brief: (a) =>
      `Create a 20 to 30 second video from the ${SENDER_COMPANY} team reminding ${a.firstName} at ${a.company} about our meeting on ${a.meetingWhen}. Context: ${a.context}. Warm and brief. End with the date and time.`,
  },
  "Follow-up": {
    required: ["firstName", "company", "context"],
    brief: (a) =>
      `Create a 45 to 60 second video from the ${SENDER_COMPANY} team following up with ${a.firstName} at ${a.company} after our conversation. Cover: ${a.context}. Warm and specific. End with one clear next step.`,
  },
};

// Syren designs the visuals from the brief alone, so the brand and the logo rules travel with every request.
const BRAND_BLOCK = `Brand: this video is sent by ${SENDER_COMPANY} to a customer or prospect, so it must look and feel like ${SENDER_COMPANY}. ${BRAND_GUIDANCE} Show the real ${SENDER_COMPANY} logo on the opening and closing frames, with the customer's real company logo next to it. Retrieve both logos from their official brand assets; never draw, recreate or guess a logo, and never use another company's mark. If you cannot get the customer's real logo, show their company name as plain text instead. Speak on behalf of the ${SENDER_COMPANY} team. ${VIDEO_LANGUAGE}, friendly and concise, one clear next step, no pricing or claims. A friendly on-screen presenter, minimal on-screen text. Do not ask clarifying questions; use sensible defaults for anything not stated.`;

// The log sheet's columns, A to H.
const LOG_COLUMNS = {
  loggedAt: "COL$A",
  type: "COL$B",
  company: "COL$C",
  firstName: "COL$D",
  requesterEmail: "COL$E",
  videoId: "COL$F",
  shareUrl: "COL$G",
  status: "COL$H",
};

const InputSchema = z
  .object({
    id: z.string().nullable().optional(),
    answers: z.record(z.string(), z.unknown()).nullable().optional(),
    // Test runs only: return the brief without calling Synthesia, because every video spends credits.
    dryRun: z.boolean().optional(),
  })
  .loose();

const ToolResultSchema = z
  .object({
    cursor: z.string().optional(),
    state: z.string().optional(),
    video_id: z.string().optional(),
    publication_id: z.string().optional(),
    share_url: z.string().optional(),
  })
  .loose();

const workflow = defineDurable(
  "create-personalized-synthesia-videos-from-typeform-requests",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const raw = input.answers ?? {};
    const answers = Object.fromEntries(
      Object.entries(QUESTIONS).map(([field, question]) => [
        field,
        raw[question] == null ? "" : String(raw[question]).trim(),
      ]),
    ) as Answers;

    const loggedAt = await ctx.step("capture-logged-at", async () =>
      new Date().toISOString(),
    );

    // Every path that reaches Synthesia, or is refused before it, writes exactly one row.
    const logRow = async (status: string, videoId = "", shareUrl = "") =>
      ctx.step("log-request-row", async () =>
        sdk.runAction({
          appKey: "google-sheets",
          actionType: "write",
          actionKey: "add_row",
          connection: "google-sheets",
          inputs: {
            spreadsheet: SPREADSHEET_ID,
            worksheet: WORKSHEET_ID,
            [LOG_COLUMNS.loggedAt]: loggedAt,
            [LOG_COLUMNS.type]: answers.type,
            [LOG_COLUMNS.company]: answers.company,
            [LOG_COLUMNS.firstName]: answers.firstName,
            [LOG_COLUMNS.requesterEmail]: answers.requesterEmail,
            [LOG_COLUMNS.videoId]: videoId,
            [LOG_COLUMNS.shareUrl]: shareUrl,
            [LOG_COLUMNS.status]: status,
          },
        }),
      );

    const videoType = VIDEO_TYPES[answers.type];
    const missing = videoType
      ? [...videoType.required, "requesterEmail" as const].filter(
          (field) => !answers[field],
        )
      : [];
    if (!videoType || missing.length > 0) {
      const reason = videoType
        ? `missing ${missing.map((field) => QUESTIONS[field]).join(", ")}`
        : `unrecognised video type "${answers.type}"`;
      await logRow(`skipped: ${reason}`);
      return { skipped: true, reason };
    }

    const brief = `${videoType.brief(answers)} ${BRAND_BLOCK}`;
    if (input.dryRun) {
      return { dryRun: true, brief };
    }

    let videoId = "";
    let shareUrl = "";
    let status: string;
    try {
      // One attempt only: a retry after a timeout would make and bill a second video.
      const created = await ctx.step({
        name: "create-syren-video",
        maxAttempts: 1,
        run: async () =>
          sdk.runAction({
            appKey: "mcp-client-by-zapier",
            actionType: "write",
            actionKey: "call_tool_as_create",
            connection: "mcp-client-by-zapier",
            timeoutSeconds: 120,
            inputs: {
              _tool_name: "syren_create_video",
              _tool_filter: "structuredContent",
              brief,
              workspace_id: SYNTHESIA_WORKSPACE_ID,
            },
          }),
      });
      let cursor = ToolResultSchema.parse(created.data[0]).cursor ?? "";

      // A Syren turn commonly takes 5 to 15 minutes.
      for (let check = 1; check <= MAX_STATUS_CHECKS && !videoId; check++) {
        await ctx.wait(`wait-for-video-${check}`, STATUS_CHECK_SECONDS);
        const checked = await ctx.step(
          `check-video-status-${check}`,
          async () =>
            sdk.runAction({
              appKey: "mcp-client-by-zapier",
              actionType: "search",
              actionKey: "call_tool_as_search",
              connection: "mcp-client-by-zapier",
              inputs: {
                _tool_name: "syren_get_status",
                _tool_filter: "structuredContent",
                cursor,
              },
            }),
        );
        const result = ToolResultSchema.parse(checked.data[0]);
        if (result.state === "halted" || result.state === "needs_answer") {
          throw new Error(`Syren stopped with state "${result.state}"`);
        }
        if (result.state === "done") {
          videoId = result.video_id ?? "";
          if (!videoId) {
            throw new Error("Syren finished without a video id");
          }
        }
        cursor = result.cursor ?? cursor;
      }
      if (!videoId) {
        throw new Error("the video wasn't ready in time");
      }

      // Publishing the same version again returns the existing publication, so a retry is safe here.
      const published = await ctx.step("publish-syren-video", async () =>
        sdk.runAction({
          appKey: "mcp-client-by-zapier",
          actionType: "write",
          actionKey: "call_tool_as_create",
          connection: "mcp-client-by-zapier",
          inputs: {
            _tool_name: "syren_publish_video",
            _tool_filter: "structuredContent",
            video_id: videoId,
          },
        }),
      );
      const publicationId =
        ToolResultSchema.parse(published.data[0]).publication_id ?? "";

      for (let check = 1; check <= MAX_PUBLISH_CHECKS && !shareUrl; check++) {
        await ctx.wait(`wait-for-share-link-${check}`, PUBLISH_CHECK_SECONDS);
        const checked = await ctx.step(
          `check-publish-status-${check}`,
          async () =>
            sdk.runAction({
              appKey: "mcp-client-by-zapier",
              actionType: "search",
              actionKey: "call_tool_as_search",
              connection: "mcp-client-by-zapier",
              inputs: {
                _tool_name: "syren_get_publish_status",
                _tool_filter: "structuredContent",
                video_id: videoId,
                publication_id: publicationId,
              },
            }),
        );
        shareUrl = ToolResultSchema.parse(checked.data[0]).share_url ?? "";
      }
      if (!shareUrl) {
        throw new Error("the share link wasn't ready in time");
      }

      const found = await ctx.step("find-requester-in-slack", async () =>
        sdk.runAction({
          appKey: "slack",
          actionType: "search",
          actionKey: "user_by_email",
          connection: "slack",
          inputs: { email: answers.requesterEmail },
        }),
      );
      const requesterId = (found.data[0] as { id?: string } | undefined)?.id;

      if (requesterId) {
        await ctx.step("send-video-link-dm", async () =>
          sdk.runAction({
            appKey: "slack",
            actionType: "write",
            actionKey: "direct_message",
            connection: "slack",
            inputs: {
              channel: requesterId,
              text: `Your ${answers.type.toLowerCase()} video for ${answers.firstName} at ${answers.company} is ready: ${shareUrl}`,
              as_bot: "yes",
              unfurl: "yes",
              link_names: "no",
              send_multi: "no",
              add_edit_link: "no",
            },
          }),
        );
        status = "done: Slack DM sent";
      } else {
        status = "video ready, no Slack DM sent";
      }
    } catch (error) {
      status = `failed: ${error instanceof Error ? error.message : String(error)}`;
    }

    await logRow(status, videoId, shareUrl);
    return { status, videoId, shareUrl };
  },
);

export default workflow;
