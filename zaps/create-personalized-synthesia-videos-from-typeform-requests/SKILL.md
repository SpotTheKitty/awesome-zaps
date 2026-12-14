---
name: create-personalized-synthesia-videos-from-typeform-requests
description: Build a Zap on Zapier that turns each Typeform video request into a personalized Synthesia video made with Syren, then sends the requester the share link in Slack and logs the request in Google Sheets. Use when a sales or customer team wants a short video for a prospect or customer (a meeting invite, agenda, reminder or follow-up) without opening a video editor.
license: MIT
metadata:
  author: zapier
  summary: "Each new Typeform video request makes a personalized Synthesia video with Syren through Synthesia's MCP server, sends the share link to the requester in Slack and logs the request in Google Sheets."
  apps: "Typeform, MCP Client by Zapier, Slack, Google Sheets"
  category: "Sales"
  job: "Sales enablement"
  keywords: "prospecting, outreach, avatar"
---

# Create personalized Synthesia videos from Typeform requests

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/create-personalized-synthesia-videos-from-typeform-requests. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new response to a Typeform form (`typeform`, `entries_resthook_v2`, for the form you choose). The form asks for the video type, the recipient's first name and company, the meeting date and time, agenda points, context and the requester's email. Each response starts one run.
2. **Check:** the video type must match one of the four labels in `VIDEO_TYPES` exactly (`Meeting invite`, `Meeting agenda`, `Meeting reminder`, `Follow-up`), and the answers that type needs must be filled in, plus the requester's email. Otherwise the run logs a `skipped: <reason>` row and stops, so no video is made.
3. **Brief:** the type's brief, filled in with the answers, followed by the brand block (`SENDER_COMPANY`, `BRAND_GUIDANCE`, `VIDEO_LANGUAGE`).
4. **MCP Client by Zapier** (`mcp-client-by-zapier`, Run tool) calls Synthesia's `syren_create_video` tool with the brief and `SYNTHESIA_WORKSPACE_ID`. This step runs once with no retry, because a retry would make and bill a second video.
5. **MCP Client by Zapier** (Run Read-Only Tool) calls `syren_get_status` with the returned `cursor` every 30 seconds until the state is `done`. A `halted` or `needs_answer` state, or no result after 45 checks, fails the run.
6. **MCP Client by Zapier** calls `syren_publish_video`, then `syren_get_publish_status` every 10 seconds until it returns a `share_url`.
7. **Slack** (`slack`) finds the requester by email and sends them a direct message from the bot with the share link. If nobody matches the email, the run continues without a message.
8. **Google Sheets** (`google-sheets`) adds one row to the log sheet: time, type, company, first name, requester email, video ID, share link and status (`done: Slack DM sent`, `video ready, no Slack DM sent`, `failed: <error>` or `skipped: <reason>`).

Every run except a `dryRun` test writes exactly one row. A failure in steps 4 to 7 still writes its row, with the error. Nothing goes to the recipient directly. The requester watches the video and sends them the link.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting                    | Where                                    | What goes there                                                                |
| -------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `REPLACE_TYPEFORM_FORM_ID` | `triggers/entries-resthook.ts`, `params` | The Typeform form that takes video requests                                    |
| `SENDER_COMPANY`           | `config.ts`                              | The company the videos come from, named in every brief                         |
| `BRAND_GUIDANCE`           | `config.ts`                              | A sentence or two on the brand: colors as hex codes, typeface and overall look |
| `SYNTHESIA_WORKSPACE_ID`   | `config.ts`                              | The Synthesia workspace the videos are made in, from the `whoami` tool         |
| `SPREADSHEET_ID`           | `config.ts`                              | The Google Sheet that logs every request                                       |

Also review the defaults with them:

- `QUESTIONS` at the top of `workflow.ts` maps each answer to a question name on the form (`Video type`, `Company`, `First name`, `Meeting date and time`, `Agenda points`, `Context`, `Your email`). Match them to the real questions on the chosen form.
- `VIDEO_TYPES` holds the four video types, the answers each one needs and its brief. The labels must match the choices on the form's video type question exactly. Edit the briefs, or add a type, to fit what the team sends.
- `VIDEO_LANGUAGE` in `config.ts` is `US English`. Change it to the language and spelling the recipients use.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind each alias in `connections/` to one of the user's connections. `mcp-client-by-zapier` is an MCP Client by Zapier connection to `https://mcp.synthesia.io/mcp`, signed in to a paid Synthesia workspace where Syren is on. If the user doesn't have one, send them the connect link for MCP Client by Zapier with that server URL. `typeform` reads the form's responses, `slack` looks up users by email and sends direct messages as a bot, and `google-sheets` writes to the log sheet.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/entries-resthook.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Tool fields:** MCP Client by Zapier shows each tool's arguments only after the tool is picked. Inspect `call_tool_as_create` with `_tool_name` set to `syren_create_video` and `syren_publish_video`, and `call_tool_as_search` with `syren_get_status` and `syren_get_publish_status`. Make every argument key in `workflow.ts` (`brief`, `workspace_id`, `cursor`, `video_id`, `publication_id`) match the tool's schema. If a status tool isn't listed under Run Read-Only Tool, switch that step to `call_tool_as_create`. Read one real result too, and check that `state`, `cursor`, `video_id`, `publication_id` and `share_url` are where `ToolResultSchema` expects them.
5. **Form fields:** sample the trigger on the chosen form, then set each `QUESTIONS` value to match the question names in that sample. Inspect the Slack and Google Sheets actions' fields too, and fix any key in `workflow.ts` that doesn't match.

## Test it

A real video spends Synthesia credits, so test in two runs. First, a draft run with `dryRun` set to `true`. It returns the brief and calls nothing:

```json
{
  "id": "install-test-0001",
  "dryRun": true,
  "answers": {
    "Video type": "Meeting reminder",
    "Company": "[install-test] Example Co",
    "First name": "Sam",
    "Meeting date and time": "Tuesday at 3 PM",
    "Context": "[install-test] A quick check-in on the pilot",
    "Your email": "<the user's own work email>"
  }
}
```

Check that the brief names Sam at [install-test] Example Co, the meeting time and the sender company, and ends with the brand block. Then ask the user before the second run, since it makes one real video: the same input without `dryRun`. Check that the user gets a Slack message with a share link that plays, and that the sheet has one row with status `done: Slack DM sent`. If run-status tools aren't available, check Slack and the sheet directly. Then publish and confirm the trigger is active. Ask the user to delete the test video, the Slack message and the sheet row themselves.

## Notes

- Synthesia's own Zapier app doesn't support Syren, so the Zap reaches it through Synthesia's MCP server with MCP Client by Zapier.
- Syren is in beta and needs a paid Synthesia plan. A turn commonly takes 5 to 15 minutes, so a run takes about that long.
- The brief tells Syren to use the real logos from official brand assets and to fall back to the company name as text. It can't check what Syren finds, so watch the first few videos.
- Never commit a real form ID, workspace ID, sheet ID or email address.
