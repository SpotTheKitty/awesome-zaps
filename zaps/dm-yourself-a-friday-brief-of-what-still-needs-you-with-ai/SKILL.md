---
name: dm-yourself-a-friday-brief-of-what-still-needs-you-with-ai
description: Build a Zap on Zapier that runs every Friday, finds the Slack mentions and DMs from the week the user hasn't replied to, lists their Google Drive files someone else edited and reads next week's calendar, then has AI write them a short brief and sends it as a Slack DM. Use when someone wants to end the week without a dropped ask, or asks for a weekly digest of what needs them.
license: MIT
metadata:
  author: zapier
  summary: "Every Friday, you get a Slack DM of the asks from this week you haven't answered, each linked to the message."
  apps: "Slack, Google Drive, Google Calendar, AI by Zapier, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Task management"
---

# DM yourself a Friday brief of what still needs you, with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-a-friday-brief-of-what-still-needs-you-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every Friday at noon Eastern (`schedule`, `everyWeek`).
2. **Slack** is searched through its API three times over the last `LOOKBACK_DAYS` (7), up to `SEARCH_PAGES` (20) pages of 100 each: messages that mention the user, messages sent to them in DMs and group DMs, and their own messages. A mention or DM counts as answered when the user posted later in the same thread, or later in the same DM. The rest are open loops. The user's ID comes from their connection (`auth.test`), so there's nothing to look up.
3. **Google Drive** lists the Google Docs, Sheets and Slides the user owns that someone else edited last, in the same window (up to `MAX_DOCS`, 20). Other files are skipped, since a folder synced from a computer changes all day with no one else involved.
4. **Google Calendar** gives the meetings with other people over the next `LOOKAHEAD_DAYS` (8), leaving out declined ones, focus time and out-of-office blocks.
5. **AI by Zapier** keeps the open loops that ask the user for something, picks the meetings worth preparing for, and writes the brief.
6. **Slack** gets the brief as a DM to the user from `BOT_NAME`. When there's nothing in any of the three, nothing is sent.

## Ask the user

There's no `REPLACE_…` value. Ask when they wrap up their week, and set `dow`, `hod` and `timezone_override` in `triggers/every-week.ts` (Friday at 12:00 PM `America/New_York` by default; Monday is `"0"`).

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the user's own Slack connection (the searches run as them), `google-drive` and `google-calendar` to their Google account, and `ai` to AI by Zapier.
2. **Source:** publish `workflow.ts` and `config.ts`. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `direct_message` action with the user's connection before the first test run, and fix any key in `workflow.ts` that doesn't match. Slack, Google Drive and Google Calendar are read through their APIs, so there's nothing else to inspect.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP). The brief only ever goes to the user, so the test is safe to run on their real week. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Confirm the brief arrives as a DM and that each open loop is a real ask they haven't answered, linked to the message. Check one they did answer is missing. The user deletes the test DM, not the agent.

## Notes

- Only the user sees the brief, so it reads DMs and private channels the user is in. Nothing is posted anywhere else.
- A reply in a different place doesn't count as an answer: if someone asks in a channel thread and the user answers in a DM, the ask still shows. The AI drops it if the ask was settled in the message itself.
- Slack allows each app about 20 searches a minute per workspace, and every Zap on Zapier's Slack app in that workspace shares it. Each page of a search is its own step, so a rate-limited page waits and tries again on its own, and a busy week can take several minutes to read.
- Slack search doesn't index bot messages, so alerts from other zaps never show up as open loops.
- The AI sees each message's first 400 characters, each file's name and last editor, and each meeting's title, time, guest count and first 300 characters of its description.
