import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  DIGEST_HOUR,
  MAX_EMAILS,
  MAX_LISTED,
  MY_DOMAIN,
  PITCH_LABEL,
  PITCH_QUERY,
  SLACK_CHANNEL,
  SORT_INSTRUCTIONS,
  TIMEZONE,
  WINDOW_MINUTES,
} from "./config.ts";

const sdk = createZapierSdk();

const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";

// The hourly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const ProfileSchema = z.object({ emailAddress: z.string() }).loose();

const ListSchema = z
  .object({
    messages: z
      .array(z.object({ id: z.string(), threadId: z.string() }).loose())
      .default([]),
    nextPageToken: z.string().optional(),
  })
  .loose();

const MessageSchema = z
  .object({
    threadId: z.string(),
    snippet: z.string().default(""),
    payload: z
      .object({
        headers: z
          .array(z.object({ name: z.string(), value: z.string() }))
          .default([]),
      })
      .loose()
      .optional(),
  })
  .loose();

const LabelsSchema = z
  .object({
    labels: z
      .array(z.object({ id: z.string(), name: z.string() }).loose())
      .default([]),
  })
  .loose();

const LabelSchema = z.object({ id: z.string() }).loose();

async function gmail(path: string, body?: unknown): Promise<unknown> {
  const response = await sdk.fetch(`${GMAIL}${path}`, {
    connection: "gmail",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  if (!response.ok) {
    throw new Error(`Gmail returned ${response.status} for ${path}`);
  }
  return response.json();
}

// Sender, subject, preview and a link for each message, read one at a time.
async function readMessages(ids: string[]): Promise<
  {
    id: string;
    threadId: string;
    from: string;
    subject: string;
    snippet: string;
    link: string;
  }[]
> {
  const { emailAddress } = ProfileSchema.parse(await gmail("/profile"));
  const found = [];
  for (const id of ids) {
    const message = MessageSchema.parse(
      await gmail(
        `/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`,
      ),
    );
    const header = (name: string) =>
      message.payload?.headers.find((h) => h.name === name)?.value ?? "";
    found.push({
      id,
      threadId: message.threadId,
      from: header("From"),
      subject: header("Subject") || "(no subject)",
      snippet: message.snippet,
      // authuser opens the right account when the person is signed in to more than one.
      link: `https://mail.google.com/mail/?authuser=${encodeURIComponent(emailAddress)}#all/${message.threadId}`,
    });
  }
  return found;
}

// "Jane Doe <jane@example.com>" becomes "Jane Doe"; a bare address stays as it is.
function senderName(from: string): string {
  return from.replace(/\s*<[^>]*>\s*$/, "").replace(/^"|"$/g, "") || from;
}

// Slack reads <, > and & as markup, so subjects are escaped before they go in a link label.
function slackText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const workflow = defineDurable(
  "archive-sales-pitches-in-gmail-with-ai",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    const run = await ctx.step("set-window", async () => {
      const now = Date.now();
      const hour = Number(
        new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          hourCycle: "h23",
          timeZone: TIMEZONE,
        }).format(now),
      );
      return {
        after: Math.floor((now - WINDOW_MINUTES * 60_000) / 1000),
        sendList: hour === DIGEST_HOUR,
      };
    });

    const emails = await ctx.step("read-inbox", async () => {
      const query = `${PITCH_QUERY} -from:${MY_DOMAIN} after:${run.after}`;
      const list = ListSchema.parse(
        await gmail(
          `/messages?q=${encodeURIComponent(query)}&maxResults=${MAX_EMAILS}`,
        ),
      );
      return readMessages(list.messages.map((m) => m.id));
    });

    const pitches = emails.length
      ? await ctx.step("find-pitches", async () => {
          const result = await sdk.runAction({
            appKey: "ai",
            actionType: "write",
            actionKey: "get_completion",
            inputs: {
              model_id: AI_MODEL_ID,
              authentication_id: AI_AUTHENTICATION_ID,
              instructions: SORT_INSTRUCTIONS,
              inputFields: {
                emails: JSON.stringify(
                  emails.map(({ id, from, subject, snippet }) => ({
                    id,
                    from,
                    subject,
                    snippet,
                  })),
                ),
              },
              includeWorkflowData: false,
              outputFields: [
                {
                  name: "pitch_ids",
                  description:
                    "Ids of the emails that are pitches, separated by commas.",
                  type: "text",
                  isRequired: false,
                },
              ],
            },
          });
          const output = result.data[0] as { pitch_ids?: string } | undefined;
          const picked = new Set(
            (output?.pitch_ids ?? "").split(/[\s,]+/).filter(Boolean),
          );
          return emails.filter((email) => picked.has(email.id));
        })
      : [];

    if (pitches.length === 0 && !run.sendList) {
      return { checked: emails.length, archived: 0 };
    }

    const labelId = await ctx.step("find-label", async () => {
      const { labels } = LabelsSchema.parse(await gmail("/labels"));
      const existing = labels.find((label) => label.name === PITCH_LABEL);
      if (existing) return existing.id;
      return LabelSchema.parse(
        await gmail("/labels", {
          name: PITCH_LABEL,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
        }),
      ).id;
    });

    // The whole thread is archived, so a pitch with an earlier follow-up leaves the inbox in one go.
    for (const threadId of new Set(pitches.map((p) => p.threadId))) {
      await ctx.step(`archive-${threadId}`, async () => {
        await gmail(`/threads/${threadId}/modify`, {
          addLabelIds: [labelId],
          removeLabelIds: ["INBOX"],
        });
        return threadId;
      });
    }

    if (!run.sendList) {
      return { checked: emails.length, archived: pitches.length };
    }

    const archived = await ctx.step("read-archived", async () => {
      const list = ListSchema.parse(
        await gmail(
          `/messages?labelIds=${labelId}&q=${encodeURIComponent("newer_than:1d")}&maxResults=${MAX_LISTED}`,
        ),
      );
      return {
        more: Boolean(list.nextPageToken),
        emails: await readMessages(list.messages.map((m) => m.id)),
      };
    });

    if (archived.emails.length === 0) {
      return { checked: emails.length, archived: pitches.length, listed: 0 };
    }

    const count = archived.emails.length;
    const lines = archived.emails.map(
      (email) =>
        `• <${email.link}|${slackText(email.subject)}> from ${slackText(senderName(email.from))}`,
    );
    const text = [
      `*${archived.more ? `${count}+` : count} ${count === 1 ? "pitch" : "pitches"} archived in the last day,* under the ${PITCH_LABEL} label. If one isn't a pitch, open it and move it back to your inbox.`,
      ...lines,
      ...(archived.more ? [`More are under ${PITCH_LABEL} in Gmail.`] : []),
    ].join("\n");

    // A member ID (U… or W…) gets the list as a DM; anything else is a channel.
    const toPerson = /^[UW][A-Z0-9]+$/.test(SLACK_CHANNEL);
    const posted = await ctx.step("post-list", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: toPerson ? "direct_message" : "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL,
          text,
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return {
      checked: emails.length,
      archived: pitches.length,
      listed: archived.emails.length,
      posted: posted.data[0] ?? null,
    };
  },
);

export default workflow;
