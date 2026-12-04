import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  BOT_NAME,
  FLAG_EMOJI,
  MODEL_ID,
  NEEDS_A_LINK,
  SLACK_CHANNEL_ID,
  USABLE_LINK,
} from "./config.ts";

const sdk = createZapierSdk();

const INSTRUCTIONS = `You check new requests posted in a team's Slack channel before the team starts on them.

Set needs_link to Yes only when the request matches this description: ${NEEDS_A_LINK}

Set has_usable_link to Yes only when the request already includes a link that fits this: ${USABLE_LINK} The links found in the message are in inputFields.links; judge them, and the message text, by what they point to.

When needs_link is Yes and has_usable_link is No, write ask: one or two friendly sentences to the person who sent the request, asking for the missing link and saying which kind of link the team needs. Don't greet them by name and don't repeat the request back. Otherwise leave ask empty.`;

// The Slack message as the channel trigger delivers it.
const InputSchema = z
  .object({
    ts: z.string(),
    thread_ts: z.string().nullable().optional(),
    text: z.string().nullable().optional(),
    bot_id: z.string().nullable().optional(),
    user: z
      .object({ id: z.string().nullable().optional() })
      .loose()
      .nullable()
      .optional(),
  })
  .loose();

const ReactionSchema = z
  .object({ ok: z.boolean(), error: z.string().optional() })
  .loose();

// Slack wraps links as <url> or <url|label>.
function linksIn(text: string): string[] {
  return [...text.matchAll(/<(https?:\/\/[^|>]+)(?:\|[^>]*)?>/g)].map(
    (match) => match[1],
  );
}

// A request a form or bot posts usually tags the person who sent it.
function requesterOf(input: z.infer<typeof InputSchema>, text: string) {
  if (!input.bot_id && input.user?.id) {
    return input.user.id;
  }
  return /<@([UW][A-Z0-9]+)>/.exec(text)?.[1] ?? null;
}

const workflow = defineDurable(
  "flag-slack-requests-missing-a-link-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    // Replies inside a thread are follow-ups, including this zap's own asks.
    if (input.thread_ts && input.thread_ts !== input.ts) {
      return { skipped: true, reason: "threaded-reply", ts: input.ts };
    }

    const text = (input.text ?? "").trim();
    if (!text) {
      return { skipped: true, reason: "no-text", ts: input.ts };
    }

    const check = await ctx.step("check-request", async () =>
      sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: MODEL_ID,
          authentication_id: "0",
          instructions: INSTRUCTIONS,
          inputFields: { request: text, links: linksIn(text).join("\n") },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "needs_link",
              type: "category_single",
              options: ["Yes", "No"],
              isRequired: true,
            },
            {
              name: "has_usable_link",
              type: "category_single",
              options: ["Yes", "No"],
              isRequired: true,
            },
            { name: "ask", type: "text", isRequired: false },
          ],
        },
      }),
    );

    const result = (check.data[0] ?? {}) as Record<string, unknown>;
    const ask = String(result.ask ?? "").trim();
    const missing =
      String(result.needs_link ?? "") === "Yes" &&
      String(result.has_usable_link ?? "") === "No";
    if (!missing || !ask) {
      return { ts: input.ts, flagged: false };
    }

    await ctx.step("add-flag-reaction", async () => {
      const response = await sdk.fetch("https://slack.com/api/reactions.add", {
        method: "POST",
        connection: "slack",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          channel: SLACK_CHANNEL_ID,
          timestamp: input.ts,
          name: FLAG_EMOJI,
        }),
      });
      const body = ReactionSchema.parse(await response.json());
      // A retried run finds its own reaction already there.
      if (!body.ok && body.error !== "already_reacted") {
        throw new Error(`Slack couldn't add the reaction: ${body.error}`);
      }
      return body.ok;
    });

    const requester = requesterOf(input, text);
    const reply = await ctx.step("ask-for-link", async () =>
      sdk.runAction({
        appKey: "slack",
        actionType: "write",
        actionKey: "channel_message",
        connection: "slack",
        inputs: {
          channel: SLACK_CHANNEL_ID,
          thread_ts: input.ts,
          text: requester ? `<@${requester}> ${ask}` : ask,
          as_bot: "yes",
          username: BOT_NAME,
          add_edit_link: "no",
        },
      }),
    );

    return { ts: input.ts, flagged: true, reply: reply.data[0] ?? null };
  },
);

export default workflow;
