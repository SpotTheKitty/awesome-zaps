import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_MODEL_ID,
  BOT_NAME,
  COMPANY_COLUMN,
  EMPLOYEES_COLUMN,
  LINK_COLUMN,
  MIN_EMPLOYEES,
  SLACK_CHANNEL,
  STORY_COLUMN,
  SUMMARY_INSTRUCTIONS,
} from "./config.ts";

const sdk = createZapierSdk();

// The new story row as the Zapier Tables trigger delivers it. Values are keyed by column.
const InputSchema = z
  .object({
    record_id: z.string(),
    new: z.object({ data: z.record(z.string(), z.unknown()) }).loose(),
  })
  .loose();

type Rec = Record<string, unknown>;
const str = (v: unknown) =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";

// "1,200", "1001-5000" and "500+" all count by their first number.
function employeeCount(value: unknown): number {
  const match = str(value).replace(/,/g, "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

const workflow = defineDurable(
  "post-new-enterprise-customer-stories-to-slack-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const row = input.new.data;
    const company = str(row[COMPANY_COLUMN]) || "A new customer";
    const employees = employeeCount(row[EMPLOYEES_COLUMN]);
    const story = str(row[STORY_COLUMN]).slice(0, 8000);
    const link = LINK_COLUMN ? str(row[LINK_COLUMN]) : "";

    if (employees < MIN_EMPLOYEES) {
      return {
        skipped: true,
        reason: employees ? "under-min-employees" : "no-employee-count",
        recordId: input.record_id,
        company,
        employees,
      };
    }

    const written = await ctx.step("write-summary", async () => {
      if (!story) {
        return { summary: "", bestFor: "" };
      }
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: "0",
          instructions: SUMMARY_INSTRUCTIONS,
          inputFields: {
            company,
            employees: String(employees),
            story,
          },
          includeWorkflowData: false,
          outputFields: [
            { name: "summary", type: "text", isRequired: true },
            { name: "best_for", type: "text", isRequired: true },
          ],
        },
      });
      const out = (result.data[0] ?? {}) as Rec;
      return { summary: str(out.summary), bestFor: str(out.best_for) };
    });

    const lines = [
      `*New enterprise customer story: ${company}* (${str(row[EMPLOYEES_COLUMN])} employees)`,
      written.summary || "The story has no text yet.",
      written.bestFor ? `*Good for:* ${written.bestFor}` : "",
      link,
    ].filter(Boolean);

    await ctx.step("post-story", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL,
          text: lines.join("\n"),
          as_bot: "yes",
          username: BOT_NAME,
          add_edit_link: "no",
        },
      }),
    );

    return { posted: true, recordId: input.record_id, company, employees };
  },
);

export default workflow;
