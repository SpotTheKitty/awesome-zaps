import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  GRANOLA_API_KEY,
  IDEAS,
  IDEAS_INSTRUCTIONS,
  LOOKBACK_DAYS,
  MAX_NOTE_CHARS,
  MAX_NOTES,
} from "./config.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;
const GRANOLA = "https://public-api.granola.ai/v1";
const CALENDAR =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";
// Calendar entries that aren't meetings.
const NOT_MEETINGS = new Set(["outOfOffice", "focusTime", "workingLocation"]);

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const AuthSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    user_id: z.string().optional(),
  })
  .loose();

const ListSchema = z
  .object({
    notes: z.array(z.object({ id: z.string() }).loose()).default([]),
    hasMore: z.boolean().default(false),
    cursor: z.string().nullable().optional(),
  })
  .loose();

const NoteSchema = z
  .object({
    title: z.string().nullable().optional(),
    web_url: z.string().default(""),
    created_at: z.string().default(""),
    summary_markdown: z.string().nullable().optional(),
    summary_text: z.string().nullable().optional(),
    private_notes_markdown: z.string().nullable().optional(),
  })
  .loose();

const EventsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            summary: z.string().default(""),
            eventType: z.string().optional(),
            status: z.string().optional(),
            recurringEventId: z.string().optional(),
            start: z.object({ dateTime: z.string().optional() }).loose(),
            attendees: z
              .array(
                z
                  .object({
                    self: z.boolean().optional(),
                    responseStatus: z.string().optional(),
                  })
                  .loose(),
              )
              .default([]),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

async function getJson(
  url: string,
  init: Parameters<typeof sdk.fetch>[1],
): Promise<unknown> {
  const response = await sdk.fetch(url, init);
  if (!response.ok) {
    throw new Error(
      `${url} returned ${response.status}: ${await response.text()}`,
    );
  }
  return response.json();
}

// Zapier's Granola connection doesn't work with the public API, so the key goes in the header and no connection is passed.
function granolaJson(path: string): Promise<unknown> {
  return getJson(`${GRANOLA}${path}`, {
    headers: { Authorization: `Bearer ${GRANOLA_API_KEY}` },
  });
}

const workflow = defineDurable(
  "suggest-3-things-to-automate-from-your-weeks-meetings-with-ai",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const window = await ctx.step("set-window", async () => {
      const now = Date.now();
      return {
        now: new Date(now).toISOString(),
        since: new Date(now - LOOKBACK_DAYS * DAY_MS).toISOString(),
      };
    });

    const noteIds = await ctx.step("list-notes", async () => {
      const ids: string[] = [];
      let cursor: string | null | undefined;
      do {
        const page = ListSchema.parse(
          await granolaJson(
            `/notes?created_after=${encodeURIComponent(window.since)}&page_size=30${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
          ),
        );
        ids.push(...page.notes.map((n) => n.id));
        cursor = page.hasMore ? page.cursor : null;
      } while (cursor && ids.length < MAX_NOTES);
      return ids.slice(0, MAX_NOTES);
    });

    const notes = await ctx.step("read-notes", async () => {
      const read = [];
      for (const id of noteIds) {
        const note = NoteSchema.parse(await granolaJson(`/notes/${id}`));
        read.push({
          title: note.title || "Untitled meeting",
          day: note.created_at.slice(0, 10),
          url: note.web_url,
          summary: (note.summary_markdown ?? note.summary_text ?? "").slice(
            0,
            MAX_NOTE_CHARS,
          ),
          myNotes: (note.private_notes_markdown ?? "").slice(0, MAX_NOTE_CHARS),
        });
      }
      return read;
    });

    const meetings = await ctx.step("read-calendar", async () => {
      const body = EventsSchema.parse(
        await getJson(
          `${CALENDAR}?timeMin=${encodeURIComponent(window.since)}&timeMax=${encodeURIComponent(window.now)}&singleEvents=true&orderBy=startTime&maxResults=250`,
          { connection: "google-calendar" },
        ),
      );
      return body.items
        .filter((e) => {
          const self = e.attendees.find((a) => a.self);
          return (
            e.status !== "cancelled" &&
            !NOT_MEETINGS.has(e.eventType ?? "") &&
            e.start.dateTime &&
            self?.responseStatus !== "declined" &&
            e.attendees.some((a) => !a.self)
          );
        })
        .map((e) => ({
          title: e.summary,
          day: (e.start.dateTime ?? "").slice(0, 10),
          repeats: Boolean(e.recurringEventId),
          guests: e.attendees.filter((a) => !a.self).length,
        }));
    });

    if (notes.length === 0 && meetings.length === 0) {
      return { sent: false, reason: "no-meetings-this-week" };
    }

    const ideas = await ctx.step("find-ideas", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: IDEAS_INSTRUCTIONS.replaceAll("{ideas}", String(IDEAS)),
          inputFields: {
            meeting_notes: JSON.stringify(notes),
            calendar: JSON.stringify(meetings),
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "ideas",
              description: "The ideas as one Slack message.",
              type: "text",
              isRequired: true,
            },
          ],
        },
      });
      const output = result.data[0] as { ideas?: string } | undefined;
      return (output?.ideas ?? "").trim();
    });

    if (!ideas) {
      throw new Error("AI by Zapier returned no ideas");
    }

    const me = await ctx.step("find-me", async () => {
      const body = AuthSchema.parse(
        await getJson("https://slack.com/api/auth.test", {
          connection: "slack",
        }),
      );
      if (!body.ok || !body.user_id) {
        throw new Error(`Slack couldn't identify the user: ${body.error}`);
      }
      return body.user_id;
    });

    const sent = await ctx.step("send-ideas", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "direct_message",
        connection: "slack",
        inputs: {
          channel: me,
          text: ideas,
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return {
      read: { notes: notes.length, meetings: meetings.length },
      sent: sent.data[0] ?? null,
    };
  },
);

export default workflow;
