import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  BOT_NAME,
  MAX_ITEM_CHARS,
  SLACK_CHANNEL,
  WATCH_FOR,
  WHY_IT_MATTERS,
} from "./config.ts";

const sdk = createZapierSdk();

const INSTRUCTIONS = `You decide whether one new item from a feed someone follows is worth interrupting them for. You get the item's title, link and text.

Set matches to Yes only when the item clearly fits this: ${WATCH_FOR}

When matches is Yes, write headline: one short line on what happened, naming who did it and what it is, in plain words. Use only what the item says. ${
  WHY_IT_MATTERS
    ? `Then write why: one sentence on what it means for them, given this reason they follow it: ${WHY_IT_MATTERS} Leave why empty if the item gives no real link to that reason.`
    : "Leave why empty."
} When matches is No, leave both empty.`;

// The new item as the RSS trigger delivers it. Feeds differ in which text field they fill.
const InputSchema = z
  .object({
    title: z.string().nullable().optional(),
    link: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    content: z.string().nullable().optional(),
  })
  .loose();

function plainText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// Slack reads <, > and & as markup, so text is escaped before it goes in a message.
function slackText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const workflow = defineDurable(
  "watch-rss-feeds-and-alert-slack-when-a-post-matters-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const title = (input.title ?? "").trim();
    const link = (input.link ?? "").trim();
    const text = plainText(
      input.content || input.description || input.summary || "",
    ).slice(0, MAX_ITEM_CHARS);
    if (!title && !text) {
      return { skipped: true, reason: "empty-item" };
    }

    const check = await ctx.step("check-item", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: INSTRUCTIONS,
          inputFields: { title, link, text },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "matches",
              type: "category_single",
              options: ["Yes", "No"],
              isRequired: true,
            },
            { name: "headline", type: "text", isRequired: false },
            { name: "why", type: "text", isRequired: false },
          ],
        },
      });
      const output = (result.data[0] ?? {}) as Record<string, unknown>;
      return {
        matches: String(output.matches ?? "") === "Yes",
        headline: String(output.headline ?? "").trim(),
        why: String(output.why ?? "").trim(),
      };
    });

    if (!check.matches) {
      return { title, matched: false };
    }

    const headline = slackText(check.headline || title);
    const lines = [link ? `*<${link}|${headline}>*` : `*${headline}*`];
    if (check.why) lines.push(slackText(check.why));

    // A member ID (U… or W…) gets the alert as a DM; anything else is a channel.
    const toPerson = /^[UW][A-Z0-9]+$/.test(SLACK_CHANNEL);
    const posted = await ctx.step("post-alert", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: toPerson ? "direct_message" : "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL,
          text: lines.join("\n"),
          as_bot: "yes",
          username: BOT_NAME,
          unfurl: "no",
          add_edit_link: "no",
        },
      }),
    );

    return { title, matched: true, posted: posted.data[0] ?? null };
  },
);

export default workflow;
