---
name: upload-livestorm-recordings-to-youtube-with-ai
description: Build a Zap on Zapier that uploads each Livestorm webinar recording to YouTube as unlisted when the session ends, with a description and tags AI by Zapier writes from the event's registration page, and DMs the user the video link in Slack. Use when a team runs webinars in Livestorm and uploads the recordings to YouTube by hand.
license: MIT
metadata:
  author: zapier
  summary: "When a Livestorm session ends, its recording goes up on YouTube as unlisted with a description AI wrote from the event page, and you get the link in Slack."
  apps: "Livestorm, YouTube, Slack, AI by Zapier"
  category: "Marketing"
  job: "Content media production"
---

# Upload Livestorm recordings to YouTube with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/upload-livestorm-recordings-to-youtube-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a session of any of the user's Livestorm events ends (`livestorm`, `session_ended`).
2. **Livestorm** reads the session. A session with no attendees, or shorter than `MIN_MINUTES` (10), counts as a rehearsal and is skipped.
3. **Workflow** waits `PROCESSING_WAIT_MINUTES` (45) for Livestorm to process the recording, then looks for the session's video, checking again every `RECORDING_CHECK_MINUTES` (10) up to `RECORDING_CHECKS` (5) times.
4. **Livestorm** reads the event's title and registration page copy.
5. **AI by Zapier** (`ai`) rewrites that copy for someone watching the recording, without the sign-up lines, dates or future tense, and picks 5 to 10 tags. An event with no registration copy gets its title as the description.
6. **YouTube** uploads the recording with that title, description and tags, as `YOUTUBE_PRIVACY` (unlisted). The upload runs once and is never retried, since a retry after YouTube accepted the file would post the video twice.
7. **Slack** DMs the user the video link as `BOT_NAME`, with a reminder to check it before making it public.

The Zap never makes a video public, never adds one to a playlist and never changes the Livestorm event.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting         | Where       | What goes there                                                            |
| --------------- | ----------- | -------------------------------------------------------------------------- |
| `SLACK_USER_ID` | `config.ts` | The user's own Slack member ID (U…), looked up with their Slack connection |

Then ask which YouTube channel the recordings go to, and show the user the defaults in `config.ts`. `DESCRIPTION_FOOTER` adds the same closing text to every description, like a link to their site. `DESCRIPTION_INSTRUCTIONS` is the prompt for the rewrite.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `livestorm` to the user's Livestorm connection, `youtube` to the YouTube connection for the channel they named, and `slack` to their Slack connection. `ai` runs on AI by Zapier's managed credentials and needs no connection of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/session-ended.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** before the first test run, inspect the Livestorm `session_ended` trigger's output, the YouTube `upload_video` action, the AI by Zapier `get_completion` action and the Slack `direct_message` action with the user's connections. Confirm the trigger delivers the session's `id` (or `session_id`), that `upload_video` takes the recording's URL in `video` and returns the new video's `id`, and fix any key in `workflow.ts` that doesn't match.

## Test it

Test on a past session that already has a recording, so nothing waits on Livestorm. In the draft only, set `PROCESSING_WAIT_MINUTES` to `0` and `YOUTUBE_PRIVACY` to `"private"`, and point `SLACK_USER_ID` at the user. Find a session ID from one of the user's recent events with their Livestorm connection (`GET https://api.livestorm.co/v1/events/{id}/sessions`), then run this sample as a draft test (`run_workflow_draft` in Zapier MCP), with `SESSION_ID` replaced by that ID:

```json
{
  "id": "SESSION_ID"
}
```

Confirm a private video with the session's recording, the event's title and a rewritten description shows up in YouTube Studio, and that the user got the DM with its link. Run it once more on a session with no attendees and confirm the run ends with `"skipped": true` and nothing uploads. Put `PROCESSING_WAIT_MINUTES` and `YOUTUBE_PRIVACY` back to their defaults before publishing. The user deletes the test video, not the agent.

## Notes

- Each recording makes one AI by Zapier call. The event's title and registration copy go to AI by Zapier; the recording itself doesn't.
- The description comes from the registration page, which was written before the session. Check it against what the speakers covered before making the video public.
- A long recording can take several minutes to upload. The upload step waits up to 15 minutes.
- If the upload fails partway, check YouTube Studio for a half-made video before running it again.
