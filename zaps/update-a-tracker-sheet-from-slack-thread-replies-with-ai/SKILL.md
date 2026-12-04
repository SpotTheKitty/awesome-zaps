---
name: update-a-tracker-sheet-from-slack-thread-replies-with-ai
description: Build a Zap on Zapier that reads each new reply in a Slack channel's threads and, when the thread is linked in a Google Sheets tracker and the reply clearly moves the work (a handoff, an approval, a send-back for changes, a launch), has AI by Zapier pick the new status and writes it to that row. Use when a team discusses its work in Slack threads and the tracker's status column keeps falling behind.
license: MIT
metadata:
  author: zapier
  summary: "When a reply in a Slack thread moves a piece of work along, like a handoff for review or a send-back for changes, AI picks the new status and the Zap updates that row of your Google Sheets tracker."
  apps: "Slack, Google Sheets, AI by Zapier"
  category: "Marketing"
  job: "Content media production"
---

# Update a tracker sheet from Slack thread replies with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/update-a-tracker-sheet-from-slack-thread-replies-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new message is posted in the team's channel (`slack`, `channel_message`). Posts from bots don't start it.
2. **Workflow** keeps only replies inside a thread and skips top-level posts and empty messages.
3. **Google Sheets** is read through its API: the `LINK_COLUMN` and `STATUS_COLUMN` columns of the `SHEET_NAME` tab. The workflow finds the row whose link points to the reply's thread, either the thread itself or a reply in it. When no row links to the thread, the Zap stops there.
4. **AI by Zapier** reads the reply and the row's current status and picks one of `STATUSES`, or No change. It picks a status only when the reply clearly hands the work off, approves it, sends it back or says it's live.
5. **Google Sheets** gets the new status in that row's `STATUS_COLUMN` cell. Nothing else in the sheet changes, and nothing is posted in Slack.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting          | Where                         | What goes there                                                                                  |
| ---------------- | ----------------------------- | ------------------------------------------------------------------------------------------------ |
| `channel`        | `triggers/channel-message.ts` | The channel where the tracked work is discussed. Look up its ID (C…) with their Slack connection |
| `SPREADSHEET_ID` | `config.ts`                   | The tracker sheet. Look up its ID with their Google Sheets connection                            |
| `SHEET_NAME`     | `config.ts`                   | The name of the tab that holds the tracker                                                       |

Then open the tracker with them and set the defaults in `config.ts` to match it. `LINK_COLUMN` is the column with each row's Slack thread link (C by default), and `STATUS_COLUMN` is the one the Zap writes (D by default). `STATUSES` lists the tracker's statuses in the tracker's exact words, since the Zap only writes a value from that list. If rows don't have thread links yet, the Zap has nothing to match, so ask the user to paste each piece's thread link into `LINK_COLUMN` first. In Slack, that's Copy link on the thread's first message.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the user's Slack connection for the workspace with the channel, and `google-sheets` to their Google Sheets connection for an account that can edit the tracker. `ai` uses AI by Zapier and needs no account of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/channel-message.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `channel_message` trigger's output and the AI by Zapier `get_completion` action with the user's connections before the first test run. Confirm the trigger's payload has `ts`, `thread_ts` and `text`, and fix any key in `workflow.ts` that doesn't match. Google Sheets is read and written through its API with the `google-sheets` connection, so there's no Sheets action to inspect.

## Test it

Test on a copy, so the real tracker isn't touched. Make a test sheet with the same columns and one row, and post a message labelled `[install-test]` in a test channel the user owns, such as "[install-test] Draft of the onboarding guide". Put that message's link in the row's `LINK_COLUMN` and "Drafting" in its `STATUS_COLUMN`, and point `SPREADSHEET_ID` and `SHEET_NAME` at the test sheet in the draft. Then reply in the thread with "[install-test] Draft's done, it's ready for your review" and run a draft test (`run_workflow_draft` in Zapier MCP) with that reply's `ts`, `thread_ts` and text:

```json
{
  "ts": "1700000100.000200",
  "thread_ts": "1700000000.000100",
  "text": "[install-test] Draft's done, it's ready for your review"
}
```

Confirm the run ends with `"changed": true` and the test row's status now reads "In review". Run it once more with the text "[install-test] Thanks, I'll take a look tomorrow" and confirm it ends with `"changed": false`. Then point `SPREADSHEET_ID` and `SHEET_NAME` back at the real tracker. The user deletes the test sheet and messages, not the agent.

## Notes

- Each thread reply in the channel whose thread is in the tracker makes one AI by Zapier call. Replies in threads that aren't in the tracker make none.
- The AI reads only the new reply and the current status, not the rest of the thread. A reply like "yes" to an earlier question about approval reads as No change.
- The reply's text goes to AI by Zapier.
- When two rows link to the same thread, the Zap updates the first.
