import { defineDurable, type DurableContext } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  BRIEF_INSTRUCTIONS,
  LOOKAHEAD_DAYS,
  LOOKBACK_DAYS,
  MAX_DOCS,
  SEARCH_PAGES,
} from "./config.ts";

const sdk = createZapierSdk();

const DAY_MS = 24 * 60 * 60 * 1000;
const CALENDAR =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";
// Calendar entries that aren't meetings.
const NOT_MEETINGS = new Set(["outOfOffice", "focusTime", "workingLocation"]);
// Google Docs, Sheets and Slides. Synced and uploaded files change all day without anyone else touching them.
const DOC_TYPES = ["document", "spreadsheet", "presentation"]
  .map((t) => `mimeType = 'application/vnd.google-apps.${t}'`)
  .join(" or ");

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const AuthSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    user_id: z.string().optional(),
  })
  .loose();

const SearchSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    messages: z
      .object({
        matches: z
          .array(
            z
              .object({
                ts: z.string(),
                text: z.string().default(""),
                user: z.string().optional(),
                username: z.string().optional(),
                permalink: z.string().default(""),
                channel: z
                  .object({
                    id: z.string(),
                    name: z.string().optional(),
                    is_im: z.boolean().optional(),
                    is_mpim: z.boolean().optional(),
                  })
                  .loose(),
              })
              .loose(),
          )
          .default([]),
        paging: z
          .object({ pages: z.number().default(1) })
          .loose()
          .optional(),
      })
      .loose()
      .optional(),
  })
  .loose();

type Match = NonNullable<
  z.infer<typeof SearchSchema>["messages"]
>["matches"][number];

const FilesSchema = z
  .object({
    files: z
      .array(
        z
          .object({
            name: z.string().default(""),
            webViewLink: z.string().default(""),
            modifiedTime: z.string().default(""),
            lastModifyingUser: z
              .object({
                displayName: z.string().optional(),
                me: z.boolean().optional(),
              })
              .loose()
              .optional(),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

const EventsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            summary: z.string().default(""),
            description: z.string().default(""),
            eventType: z.string().optional(),
            status: z.string().optional(),
            start: z.object({ dateTime: z.string().optional() }).loose(),
            organizer: z
              .object({ self: z.boolean().optional() })
              .loose()
              .optional(),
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

async function getJson(url: string, connection: string): Promise<unknown> {
  const response = await sdk.fetch(url, { connection });
  if (!response.ok) {
    throw new Error(`${connection} returned ${response.status} for ${url}`);
  }
  return response.json();
}

// Where a message sits: its thread in a channel, or the whole conversation in a DM. A reply from the user in the same
// place, after the message, means they answered it.
function place(m: Match): string {
  const thread = /[?&]thread_ts=(\d+\.\d+)/.exec(m.permalink)?.[1];
  const dm = m.channel.is_im || m.channel.is_mpim;
  return `${m.channel.id}:${thread ?? (dm ? "" : m.ts)}`;
}

// Only what the brief uses, so each page stays small in the run's history.
function trim(m: Match) {
  return {
    ts: m.ts,
    user: m.user,
    from: m.username ?? "",
    where:
      m.channel.is_im || m.channel.is_mpim ? "DM" : `#${m.channel.name ?? ""}`,
    place: place(m),
    text: m.text.slice(0, 400),
    link: m.permalink,
  };
}

// One step per page of 100. Slack allows each app about 20 searches a minute per workspace, and every zap on Zapier's
// Slack app in that workspace shares it, so pages are spaced out and a rate-limited page waits a minute to try again.
async function searchSlack(
  ctx: DurableContext,
  name: string,
  query: string,
): Promise<ReturnType<typeof trim>[]> {
  const found: ReturnType<typeof trim>[] = [];
  for (let page = 1; page <= SEARCH_PAGES; page++) {
    if (page > 1) {
      await ctx.wait(`pause-${name}-${page}`, 3);
    }
    const result = await ctx.step({
      name: `search-${name}-${page}`,
      retryDelaySeconds: 60,
      run: async () => {
        const body = SearchSchema.parse(
          await getJson(
            `https://slack.com/api/search.messages?query=${encodeURIComponent(query)}&count=100&page=${page}&sort=timestamp`,
            "slack",
          ),
        );
        if (!body.ok) {
          throw new Error(`Slack search failed: ${body.error}`);
        }
        return {
          matches: (body.messages?.matches ?? []).map(trim),
          pages: body.messages?.paging?.pages ?? 1,
        };
      },
    });
    found.push(...result.matches);
    if (page >= result.pages) {
      break;
    }
  }
  return found;
}

const workflow = defineDurable(
  "dm-yourself-a-friday-brief-of-what-still-needs-you-with-ai",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const window = await ctx.step("set-window", async () => {
      const now = Date.now();
      const since = new Date(now - LOOKBACK_DAYS * DAY_MS);
      return {
        now: new Date(now).toISOString(),
        since: since.toISOString(),
        until: new Date(now + LOOKAHEAD_DAYS * DAY_MS).toISOString(),
        // Slack searches "after" a date, so give it the day before.
        dayBefore: new Date(since.getTime() - DAY_MS)
          .toISOString()
          .slice(0, 10),
      };
    });

    const me = await ctx.step("find-me", async () => {
      const body = AuthSchema.parse(
        await getJson("https://slack.com/api/auth.test", "slack"),
      );
      if (!body.ok || !body.user_id) {
        throw new Error(`Slack couldn't identify the user: ${body.error}`);
      }
      return body.user_id;
    });

    const after = `after:${window.dayBefore}`;
    // Slack's "after" works by the day, so the exact cutoff is applied here.
    const cutoff = Date.parse(window.since) / 1000;
    const asks = [
      ...(await searchSlack(ctx, "mentions", `<@${me}> ${after}`)),
      ...(await searchSlack(ctx, "dms", `to:me ${after}`)),
    ].filter(
      (m, i, all) =>
        m.user !== me &&
        Number(m.ts) >= cutoff &&
        all.findIndex((n) => n.link === m.link) === i,
    );
    const lastReply = new Map<string, number>();
    for (const m of await searchSlack(ctx, "mine", `from:me ${after}`)) {
      lastReply.set(
        m.place,
        Math.max(lastReply.get(m.place) ?? 0, Number(m.ts)),
      );
    }
    const openLoops = asks
      .filter((m) => (lastReply.get(m.place) ?? 0) < Number(m.ts))
      .map(({ from, where, text, link }) => ({ from, where, text, link }));

    const docs = await ctx.step("find-docs-that-moved", async () => {
      const query = `'me' in owners and modifiedTime > '${window.since}' and trashed = false and (${DOC_TYPES})`;
      const body = FilesSchema.parse(
        await getJson(
          `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=modifiedTime desc&pageSize=100&fields=${encodeURIComponent("files(name,webViewLink,modifiedTime,lastModifyingUser(displayName,me))")}`,
          "google-drive",
        ),
      );
      return body.files
        .filter((f) => f.lastModifyingUser && !f.lastModifyingUser.me)
        .slice(0, MAX_DOCS)
        .map((f) => ({
          name: f.name,
          editedBy: f.lastModifyingUser?.displayName ?? "",
          link: f.webViewLink,
        }));
    });

    const meetings = await ctx.step("read-next-week", async () => {
      const body = EventsSchema.parse(
        await getJson(
          `${CALENDAR}?timeMin=${encodeURIComponent(window.now)}&timeMax=${encodeURIComponent(window.until)}&singleEvents=true&orderBy=startTime&maxResults=250`,
          "google-calendar",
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
          start: e.start.dateTime ?? "",
          organizer: Boolean(e.organizer?.self),
          guests: e.attendees.filter((a) => !a.self).length,
          notes: e.description.slice(0, 300),
        }));
    });

    if (openLoops.length + docs.length + meetings.length === 0) {
      return { sent: false, reason: "nothing-to-brief" };
    }

    const brief = await ctx.step("write-brief", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: BRIEF_INSTRUCTIONS,
          inputFields: {
            today: window.now.slice(0, 10),
            unanswered_messages: JSON.stringify(openLoops),
            docs_edited_by_others: JSON.stringify(docs),
            next_weeks_meetings: JSON.stringify(meetings),
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "brief",
              description: "The Friday brief as one Slack message.",
              type: "text",
              isRequired: true,
            },
          ],
        },
      });
      const output = result.data[0] as { brief?: string } | undefined;
      return (output?.brief ?? "").trim();
    });

    if (!brief) {
      throw new Error("AI by Zapier returned no brief");
    }

    const sent = await ctx.step("send-brief", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "direct_message",
        connection: "slack",
        inputs: {
          channel: me,
          text: brief,
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return {
      read: {
        openLoops: openLoops.length,
        docs: docs.length,
        meetings: meetings.length,
      },
      sent: sent.data[0] ?? null,
    };
  },
);

export default workflow;
