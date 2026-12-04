---
name: archive-sales-pitches-in-gmail-with-ai
description: Build a Zap on Zapier that checks new Gmail inbox email every hour with AI by Zapier, labels and archives cold sales and vendor pitches, and sends the user a Slack list of what it archived once a day so they can move back anything it got wrong. Use when someone's inbox fills with vendor follow-ups and demo requests they never asked for.
license: MIT
metadata:
  author: zapier
  summary: "Every hour, AI finds the cold sales pitches in your Gmail inbox and archives them under a label. Once a day you get a Slack list of what it archived, so you can move back anything it got wrong."
  apps: "Gmail, Slack, AI by Zapier, Schedule by Zapier"
  category: "Personal Productivity"
  job: "Email management"
---

# Archive sales pitches in Gmail with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/archive-sales-pitches-in-gmail-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** every hour at half past, weekends included (`schedule`, `everyHour`).
2. **Gmail** is searched with `PITCH_QUERY` for inbox email from the last `WINDOW_MINUTES` (75 by default), up to `MAX_EMAILS` (25). The default query looks for phrases pitches tend to use, like "following up", "demo" and "pricing", and leaves out promotions, the user's own email and anyone at `MY_DOMAIN`. The workflow reads each email's sender, subject and Gmail's short preview through Gmail's API.
3. **AI by Zapier** picks the cold sales and vendor pitches from those previews (`SORT_INSTRUCTIONS`). When it isn't sure, it leaves the email alone.
4. **Gmail** adds the `PITCH_LABEL` label (Pitches by default, created on the first run that needs it) to each pitch's thread and archives the thread. Nothing is deleted, marked as read or answered.
5. **Slack** gets the list on the run in `DIGEST_HOUR` (the 3:30 PM run by default, in `TIMEZONE`): every email under the label from the last day, each linked to Gmail with its sender, as a DM or to a channel only the user reads. When nothing was archived, no list is sent.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting         | Where       | What goes there                                                                                                                           |
| --------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `SLACK_CHANNEL` | `config.ts` | Where the daily list goes: their own Slack member ID for a DM, or a channel only they read. Look up the ID with their Slack connection    |
| `MY_DOMAIN`     | `config.ts` | The domain of their work email, like `example.com`, so email from coworkers is never checked. Take it from the Gmail connection's address |
| `TIMEZONE`      | `config.ts` | Their timezone as an IANA name, like `America/New_York`, so the list arrives at the hour they expect                                      |

Then ask what time they want the list and set `DIGEST_HOUR` to match. Ask which pitches fill their inbox, and add their phrases to `PITCH_QUERY`, since the AI only sees the emails the query finds. If they work with vendors who email them often, add `-from:` for each vendor's domain.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `gmail` to the user's Gmail connection for the inbox to clean, and `slack` to their Slack connection. `ai` uses AI by Zapier and needs no account of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/every-hour.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the Slack `channel_message` and `direct_message` actions and the AI by Zapier `get_completion` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match. Gmail is read and labeled through its API with the `gmail` connection, so there's no Gmail action to inspect.

## Test it

Test on one email only, so nothing real is archived. Ask the user to send themselves an email with `[install-test]` in the subject that reads like a pitch, such as "[install-test] Following up on a quick demo" with "Hi! Just bumping this. Do you have 15 minutes this week for a demo of our analytics tool? Pricing starts at $49 a month." In the draft only, set `PITCH_QUERY` to `in:inbox subject:"[install-test]"`, `MY_DOMAIN` to `example.invalid` (the test email comes from the user's own domain, which the Zap otherwise skips), `SLACK_CHANNEL` to the user's own member ID, and `DIGEST_HOUR` to the current hour in their timezone. Then run a draft test (`run_workflow_draft` in Zapier MCP). The schedule trigger sends nothing the Zap reads, so any input works:

```json
{}
```

Confirm that the run ends with `"archived": 1`, that the test email left the inbox and sits under the Pitches label, and that the DM lists it with a link that opens it. Then put `PITCH_QUERY`, `MY_DOMAIN` and `DIGEST_HOUR` back before publishing. The user deletes the test email and the test DM, not the agent.

## Notes

- Each run with new email makes one AI by Zapier call. Runs where the query finds nothing make none.
- The AI judges each email by its sender, subject and preview only. Senders, subjects and previews go to AI by Zapier, and the list copies subjects and senders into Slack, so send it to a DM or a channel only the user reads.
- An archived email is one click from the inbox: open it from the list and move it back. To keep a sender out for good, add `-from:` with their address to `PITCH_QUERY`.
- A thread is archived whole, so a pitch and its follow-ups leave the inbox together. A new reply in the thread brings it back to the inbox, as Gmail does for any archived thread.
- To skip weekends, set `weekends` to `"no"` in `triggers/every-hour.ts`.
