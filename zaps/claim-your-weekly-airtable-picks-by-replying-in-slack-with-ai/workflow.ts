import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  CLAIM_INSTRUCTIONS,
  CLAIMED_STATUS,
  STATUS_FIELD,
} from "./config.ts";

const sdk = createZapierSdk();

// Airtable takes up to 10 records per update.
const AIRTABLE_BATCH = 10;

const InputSchema = z
  .object({
    ts: z.string(),
    channel: z.object({ id: z.string() }).loose(),
    text: z.string().nullable().optional(),
    permalink: z.string(),
  })
  .loose();

const RepliesSchema = z
  .object({
    ok: z.boolean(),
    error: z.string().optional(),
    messages: z
      .array(
        z
          .object({
            ts: z.string(),
            text: z.string().optional(),
            username: z.string().optional(),
            bot_id: z.string().optional(),
          })
          .loose(),
      )
      .default([]),
  })
  .loose();

// Each pick in the weekly post is a link to its Airtable record, so the post itself says which records to update.
const PICK_LINK =
  /<https:\/\/airtable\.com\/(app[A-Za-z0-9]+)\/(tbl[A-Za-z0-9]+)\/(rec[A-Za-z0-9]+)\|([^>]*)>/g;

// `label` keeps Slack's escaping for links back in Slack; `name` is the plain text the AI reads.
type Pick = {
  base: string;
  table: string;
  record: string;
  label: string;
  name: string;
};

function picksIn(text: string): Pick[] {
  return [...text.matchAll(PICK_LINK)].map(
    ([, base = "", table = "", record = "", label = ""]) => ({
      base,
      table,
      record,
      label,
      name: label
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&"),
    }),
  );
}

// Keeps the picks whose numbers appear in the answer, once each, in list order.
function claimedPicks(answer: string, picks: Pick[]): Pick[] {
  const numbers = new Set(
    [...answer.matchAll(/\d+/g)].map(([digits]) => Number(digits)),
  );
  return picks.filter((_, i) => numbers.has(i + 1));
}

const workflow = defineDurable(
  "claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const channel = input.channel.id;
    const reply = (input.text ?? "").trim();
    // Slack search gives a reply's thread only in its permalink.
    const threadTs = /[?&]thread_ts=(\d+\.\d+)/.exec(input.permalink)?.[1];
    if (!threadTs || threadTs === input.ts || !reply) {
      return { skipped: true, reason: "not-a-reply", ts: input.ts };
    }

    const picks = await ctx.step("read-picks", async () => {
      const response = await sdk.fetch(
        `https://slack.com/api/conversations.replies?channel=${channel}&ts=${threadTs}&limit=1`,
        { connection: "slack" },
      );
      if (!response.ok) {
        throw new Error(`Slack returned ${response.status} for the thread`);
      }
      const body = RepliesSchema.parse(await response.json());
      if (!body.ok) {
        throw new Error(`Slack couldn't read the thread: ${body.error}`);
      }
      const parent = body.messages.find((m) => m.ts === threadTs);
      // People also talk in the picks channel, so only a thread under the picks counts.
      if (!parent?.bot_id || parent.username !== BOT_NAME) return [];
      return picksIn(parent.text ?? "");
    });

    if (picks.length === 0) {
      return { skipped: true, reason: "not-a-picks-thread", ts: input.ts };
    }

    const claimed = await ctx.step("read-reply", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: CLAIM_INSTRUCTIONS,
          inputFields: {
            reply,
            picks: picks.map((pick, i) => `${i + 1}. ${pick.name}`).join("\n"),
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "claimed",
              description: 'The pick numbers, like "1,3", or "none"',
              type: "text",
              isRequired: true,
            },
          ],
        },
      });
      const output = result.data[0] as { claimed?: string } | undefined;
      return claimedPicks(output?.claimed ?? "", picks);
    });

    if (claimed.length === 0) {
      return { claimed: [], ts: input.ts };
    }

    // One weekly post links to one table.
    const { base, table } = claimed[0] as Pick;
    for (let start = 0; start < claimed.length; start += AIRTABLE_BATCH) {
      const batch = claimed.slice(start, start + AIRTABLE_BATCH);
      await ctx.step(`claim-${start}`, async () => {
        const response = await sdk.fetch(
          `https://api.airtable.com/v0/${base}/${table}`,
          {
            connection: "airtable",
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              records: batch.map((pick) => ({
                id: pick.record,
                fields: { [STATUS_FIELD]: CLAIMED_STATUS },
              })),
              typecast: true,
            }),
          },
        );
        if (!response.ok) {
          throw new Error(
            `Airtable returned ${response.status}: ${await response.text()}`,
          );
        }
        return { updated: batch.length };
      });
    }

    const names = claimed.map(
      (pick) =>
        `<https://airtable.com/${pick.base}/${pick.table}/${pick.record}|${pick.label}>`,
    );
    const confirmed = await ctx.step("confirm-in-thread", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "channel_message",
        connection: "slack",
        inputs: {
          channel,
          thread_ts: threadTs,
          text: `Set to ${CLAIMED_STATUS}: ${names.join(", ")}`,
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return {
      claimed: claimed.map((pick) => pick.name),
      ts: input.ts,
      confirmed: confirmed.data[0] ?? null,
    };
  },
);

export default workflow;
