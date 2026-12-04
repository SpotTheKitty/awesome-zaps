---
name: dm-yourself-the-top-3-from-your-airtable-backlog-each-week
description: Build a Zap on Zapier that runs every Monday morning, reads the user's Airtable backlog, ranks it by a number field they already track (estimated sign-ups, search volume, a priority score) and sends them the top 3 in Slack, each linked to its record. Use when someone keeps a long backlog in Airtable and spends the start of each week deciding what to work on.
license: MIT
metadata:
  author: zapier
  summary: "Every Monday morning, you get a Slack DM with the top 3 items in your Airtable backlog, ranked by the number you already track, each linked to its record."
  apps: "Airtable, Slack, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Task management"
---

# DM yourself the top 3 from your Airtable backlog each week

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-the-top-3-from-your-airtable-backlog-each-week. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every Monday at 8:00 AM in the account's timezone (`schedule`, `everyWeek`).
2. **Airtable** is read through its API in one call: records in `AIRTABLE_TABLE_ID` that match `BACKLOG_FORMULA` (Status is Backlog by default), sorted by `SCORE_FIELD` from highest, limited to `TOP_N` (3). When nothing matches, the Zap stops there.
3. **Slack** gets the picks as a DM or a channel post from `BOT_NAME`: each item's `NAME_FIELD` linked to its Airtable record, with its score.

There's no AI step. The ranking is the user's own number, so the same backlog gives the same picks every time.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting             | Where       | What goes there                                                                                                         |
| ------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `AIRTABLE_BASE_ID`  | `config.ts` | The base that holds the backlog. Look up its ID (`app…`) with their Airtable connection                                 |
| `AIRTABLE_TABLE_ID` | `config.ts` | The backlog table's ID (`tbl…`), so each pick links to its record                                                       |
| `SCORE_FIELD`       | `config.ts` | The number field that ranks the backlog, by its exact name. If they have none, offer to add one, like a 1 to 5 priority |
| `SLACK_CHANNEL`     | `config.ts` | Their own Slack member ID for a DM, or a channel only they read. Look it up with their Slack connection                 |

Then open the table with them. Set `NAME_FIELD` to the field with each item's name (`Name` by default). Set `BACKLOG_FORMULA` to match how they mark what's still open, using their field and value, like `{Stage} = 'Idea'`, or an empty string to rank every record. Ask what day and time they plan their week, and set `dow` and `hod` in `triggers/every-week.ts`.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `airtable` to the user's Airtable connection for an account that can read the base, and `slack` to their Slack connection.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `direct_message` and `channel_message` actions with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Airtable is read through its API with the `airtable` connection, so there's no Airtable action to inspect; check instead that `NAME_FIELD`, `SCORE_FIELD` and the field in `BACKLOG_FORMULA` match the table's field names exactly.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with `SLACK_CHANNEL` set to the user's own member ID, so the picks arrive as a DM only they see. The Zap only reads Airtable, so the real backlog is safe to test on. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Confirm the DM lists up to 3 items, highest score first, and that each link opens its record. If it says nothing came back, check `BACKLOG_FORMULA` against the table. Then set `SLACK_CHANNEL` to where the user wants the picks. The user deletes the test DM, not the agent.

## Notes

- To keep unscored items out of the picks, require a score in `BACKLOG_FORMULA` with the user's own field names, like `AND({Status} = 'Backlog', {Score} != '')`.
- The Zap reads only the name and score fields, and only those go to Slack.
- When the backlog has no matching records, nothing is sent.
- The `claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai` zap lets the user claim picks by replying in the thread. It reads the record links in this post and checks it was posted under `BOT_NAME`, so keep both as they are if the user adds it. It also needs `SLACK_CHANNEL` to be a public channel, since the Slack connection can't read a DM's thread.
