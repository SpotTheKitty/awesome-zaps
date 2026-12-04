---
name: claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai
description: Build a Zap on Zapier that watches the thread under the weekly Airtable picks in Slack, reads the user's reply with AI ("I'll take 1 and 3", "all but the podcast one") and sets those records' status in Airtable, then confirms in the thread. Use with the "dm-yourself-the-top-3-from-your-airtable-backlog-each-week" zap, when someone wants to claim their picks from Slack without opening Airtable.
license: MIT
metadata:
  author: zapier
  summary: 'Reply to your weekly Airtable picks in Slack, like "I''ll take 1 and 3", and AI by Zapier sets those records to In progress.'
  apps: "Slack, Airtable, AI by Zapier"
  category: "Personal Productivity"
  job: "Task management"
---

# Claim your weekly Airtable picks by replying in Slack, with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai. Read the files there if this skill was installed on its own.

It works on the post from the `dm-yourself-the-top-3-from-your-airtable-backlog-each-week` zap (https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-the-top-3-from-your-airtable-backlog-each-week). Build that one first, or check that the user already has it.

The picks must go to a public channel for this Zap, not a DM. It reads the picks post through Slack's API, and the Slack connection can't read DM history (Slack answers `missing_scope`). If the weekly zap sends a DM today, offer to make the user a channel of their own, like `#jess-picks`, and set the weekly zap's `SLACK_CHANNEL` to it.

## What it does

1. **Trigger:** a new message that matches a Slack search (`slack`, `message_query`). The search finds the user's own thread replies in the picks channel. Slack search doesn't index bot messages, so the Zap's own replies don't start it.
2. **Slack** is read through its API for the reply's parent message. The Zap goes on only when the parent was posted under `BOT_NAME`, then takes the picks from its Airtable links: each link names the base, table and record.
3. **AI by Zapier** reads the reply against the numbered picks and returns the numbers the user is taking, or "none" for a question, a no or anything unclear.
4. **Airtable** gets `STATUS_FIELD` set to `CLAIMED_STATUS` on those records, through its API.
5. **Slack** gets a reply in the thread from `BOT_NAME` that links each record it changed.

When the reply claims nothing, the Zap stops without writing or replying.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting          | Where                       | What goes there                                                                                              |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `REPLY_QUERY`    | `triggers/message-query.ts` | `in:<#C…> is:thread`, with the ID of the picks channel, the weekly picks zap's `SLACK_CHANNEL`               |
| `STATUS_FIELD`   | `config.ts`                 | The backlog's status field, by its exact name. Usually the field in the weekly picks zap's `BACKLOG_FORMULA` |
| `CLAIMED_STATUS` | `config.ts`                 | What a claimed pick becomes, in that field's own words, like `In progress`                                   |

`BOT_NAME` must match `BOT_NAME` in the weekly picks zap (`Weekly picks` in both by default).

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the same Slack connection the weekly picks zap posts with, `airtable` to an Airtable connection that can edit the backlog base, and `ai` to AI by Zapier.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/message-query.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `channel_message` action with the user's connection before the first test run, and fix any key in `workflow.ts` that doesn't match. Run the Slack "Find Message" search with `REPLY_QUERY` once, and check that its results have `channel.id`, `ts`, `text` and a `permalink` with `thread_ts` in it. Airtable is written through its API, so check instead that `STATUS_FIELD` matches the table's field name exactly.

## Test it

The test changes a real record. Ask the user which pick they're really taking this week, or note its status first so they can set it back.

1. Run the weekly picks zap's draft test with its `SLACK_CHANNEL` set to the picks channel, so a picks post exists there.
2. Ask the user to reply in its thread naming the pick, like "I'll take 2".
3. Run the Slack "Find Message" search with `REPLY_QUERY`, newest first, and copy the reply's `ts`, `channel.id`, `text` and `permalink` into a draft test (`run_workflow_draft` in Zapier MCP):

```json
{
  "ts": "1796332440.000100",
  "channel": { "id": "C0123456789" },
  "text": "I'll take 2",
  "permalink": "https://example.slack.com/archives/C0123456789/p1796332440000100?thread_ts=1796332436.499319"
}
```

Confirm that record's status changed in Airtable and the thread got a reply that links it. Then run it once more with `"text": "can you swap the second one?"` and confirm it returns `claimed: []` and writes nothing. The user deletes the test messages, not the agent.

## Notes

- A reply under any other post in the channel is skipped, so the user can talk in the channel without claiming anything.
- Only the reply text and the pick names go to AI by Zapier. Airtable gets the record IDs from the picks post, so the Zap reads no other records.
- `typecast` is on, so a `CLAIMED_STATUS` the single-select field doesn't have yet is added as a new option. Match the field's existing option to avoid a near-duplicate.
