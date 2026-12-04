---
name: suggest-3-things-to-automate-from-your-weeks-meetings-with-ai
description: Build a Zap on Zapier that runs every Friday, reads the user's Granola notes and Google Calendar from the past week, has AI find up to 3 pieces of repeated manual work a Zap could do, and DMs them in Slack with a build prompt for each. Use when someone wants ideas for what to automate, or says they don't know what to automate.
license: MIT
metadata:
  author: zapier
  summary: "Every Friday, AI reads your week's Granola notes and DMs you 3 things to automate, each with a prompt to build it."
  apps: "Granola, Google Calendar, Slack, AI by Zapier, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Task management"
---

# Suggest 3 things to automate from your week's meetings, with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/suggest-3-things-to-automate-from-your-weeks-meetings-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every Friday at 9:00 AM in the account's timezone (`schedule`, `everyWeek`).
2. **Granola** is read through its public API with the user's API key: the notes created in the last `LOOKBACK_DAYS` (7), newest first, up to `MAX_NOTES` (30). For each, the workflow reads the title, link, summary and the user's own notes, up to `MAX_NOTE_CHARS` (2,500) each.
3. **Google Calendar** gives the week's meetings with other people, leaving out declined ones, all-day events, focus time and out-of-office blocks. Each carries its title, day, guest count and whether it repeats.
4. **AI by Zapier** finds up to `IDEAS` (3) pieces of work the user did by hand, or said they would do, that a Zap could do. Each idea names the meeting it came from and ends with a prompt that starts "Build me a Zap that".
5. **Slack** gets the ideas as a DM to the user from `BOT_NAME`. The user's Slack ID comes from their connection (`auth.test`). When the week had no notes and no meetings, nothing is sent.

## Ask the user

Each `REPLACE_…` value is set per person.

| Setting                   | Where                            | What goes there                                                                                                                                                                                             |
| ------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REPLACE_GRANOLA_API_KEY` | `GRANOLA_API_KEY` in `config.ts` | A personal API key from the Granola desktop app (Settings, Connectors, API keys) with the Personal notes scope. It needs Granola Business or Enterprise, and on Enterprise an admin can turn API access off |

Also ask when on Friday they'd look at the ideas, and set `dow` and `hod` in `triggers/every-week.ts` (Friday at 9:00 AM by default; Monday is `"0"`). Ask the user to keep the key out of the chat if they can, for example by saving it to a file you read. Anyone who can read the workflow's source can read the key.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-calendar` to the user's Google Calendar connection and `slack` to their own Slack connection. `ai` uses AI by Zapier and needs no account of its own. Granola is read with the API key in `config.ts`, so no Granola connection is bound; Zapier's Granola app connection doesn't work with Granola's public API.
2. **Source:** publish `workflow.ts` and `config.ts`, with `REPLACE_GRANOLA_API_KEY` set to the user's key. `triggers/every-week.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `direct_message` action and the AI by Zapier `get_completion` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Google Calendar is read through its API with the `google-calendar` connection and Granola with the key, so neither has an action to inspect.

Draft and workflow tools return the source files in their responses, key included. Don't repeat those responses in the chat.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP). The ideas only go to the user, so the test is safe to run on their real week. The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

The run's output counts the notes and meetings it read. Confirm the DM arrives, that each idea traces to a real meeting from the week and its link opens that Granola note, and that each prompt names apps the user actually uses. The user deletes the test DM, not the agent.

## Notes

- A personal key reads the user's own notes. Notes in a shared Granola folder need its `folder_id` on the list call.
- The AI reads summaries and the user's own notes. It doesn't read transcripts.
- The same idea can come back the next week if the work still happens by hand. The README's Make it yours list has a way to skip ideas already built.
- The ideas copy meeting details into Slack, so they go to a DM only.
- If the key is ever exposed, revoke it in Granola and make a new one.
