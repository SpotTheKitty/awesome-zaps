import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AIRTABLE_BASE_ID,
  AIRTABLE_TABLE_ID,
  BACKLOG_FORMULA,
  BOT_NAME,
  NAME_FIELD,
  SCORE_FIELD,
  SLACK_CHANNEL,
  TOP_N,
} from "./config.ts";

const sdk = createZapierSdk();

// The weekly schedule trigger sends nothing the zap reads; the schema only checks that the input parses.
const InputSchema = z.object({}).loose();

const RecordsSchema = z
  .object({
    records: z
      .array(
        z
          .object({ id: z.string(), fields: z.record(z.string(), z.unknown()) })
          .loose(),
      )
      .default([]),
  })
  .loose();

// Slack reads <, > and & as markup, so names are escaped before they go in a link label.
function slackText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const workflow = defineDurable(
  "dm-yourself-the-top-3-from-your-airtable-backlog-each-week",
  async (ctx, rawInput) => {
    InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    // One call: Airtable filters to the backlog, sorts by the score and returns the top records.
    const picks = await ctx.step("read-top-picks", async () => {
      const params = new URLSearchParams({
        maxRecords: String(TOP_N),
        "sort[0][field]": SCORE_FIELD,
        "sort[0][direction]": "desc",
        "fields[]": NAME_FIELD,
      });
      params.append("fields[]", SCORE_FIELD);
      if (BACKLOG_FORMULA) params.set("filterByFormula", BACKLOG_FORMULA);
      const response = await sdk.fetch(
        `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}?${params}`,
        { connection: "airtable" },
      );
      if (!response.ok) {
        throw new Error(`Airtable returned ${response.status}`);
      }
      return RecordsSchema.parse(await response.json()).records.map(
        (record) => ({
          name: String(record.fields[NAME_FIELD] ?? "(no name)"),
          score: record.fields[SCORE_FIELD] ?? null,
          link: `https://airtable.com/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}/${record.id}`,
        }),
      );
    });

    if (picks.length === 0) {
      return { picks: 0, posted: null };
    }

    const lines = picks.map(
      (pick, index) =>
        `${index + 1}. <${pick.link}|${slackText(pick.name)}>${pick.score === null ? "" : `, ${SCORE_FIELD}: ${String(pick.score)}`}`,
    );
    const text = [
      `*Your top ${picks.length} from the backlog this week,* ranked by ${SCORE_FIELD}:`,
      ...lines,
    ].join("\n");

    // A member ID (U… or W…) gets the picks as a DM; anything else is a channel.
    const toPerson = /^[UW][A-Z0-9]+$/.test(SLACK_CHANNEL);
    const posted = await ctx.step("post-picks", async () =>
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

    return { picks: picks.length, posted: posted.data[0] ?? null };
  },
);

export default workflow;
