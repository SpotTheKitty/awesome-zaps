---
name: post-new-enterprise-customer-stories-to-slack-with-ai
description: Build a Zap on Zapier that watches a Zapier Tables table of customer stories and, when a story from a company with 500 or more employees is added, has AI by Zapier summarize it and posts the summary to a Slack channel. Use when a marketing or advocacy team keeps its customer stories in a table and wants sales to hear about the enterprise ones as soon as they land.
license: MIT
metadata:
  author: zapier
  summary: "When a story from a company with 500+ employees lands in your stories table, AI summarizes it and posts it to your team's Slack channel."
  apps: "Zapier Tables, Slack, AI by Zapier"
  category: "Sales"
  job: "Sales enablement"
---

# Post new enterprise customer stories to Slack with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/post-new-enterprise-customer-stories-to-slack-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new row is added to the user's customer stories table (`zapier-tables`, `new_record`).
2. **Workflow** reads the company's employee count from the row. A number like `1,200` or a range like `1,001-5,000` counts by its first number. A company under `MIN_EMPLOYEES` (500), or a row with no count, is skipped.
3. **AI by Zapier** (`ai`) writes two or three sentences on what the customer built and the result, using only facts in the story, plus one line on which conversations the story fits. A row with no story text skips this step.
4. **Slack** posts the company, its size, the summary, the "Good for" line and the story's link to `SLACK_CHANNEL` as `BOT_NAME`.

The Zap never changes the table and never posts a story under the size cutoff.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting            | Where                    | What goes there                                                   |
| ------------------ | ------------------------ | ----------------------------------------------------------------- |
| `table_id`         | `triggers/new-record.ts` | The Zapier Tables table their customer stories are added to       |
| `SLACK_CHANNEL`    | `config.ts`              | The channel the team watches for new stories (C…)                 |
| `COMPANY_COLUMN`   | `config.ts`              | The table column with the customer's company name                 |
| `EMPLOYEES_COLUMN` | `config.ts`              | The column with the company's employee count, a number or a range |
| `STORY_COLUMN`     | `config.ts`              | The column with the story, or the notes it was written from       |
| `LINK_COLUMN`      | `config.ts`              | The column with the story's link, or `""` if the table has none   |

Then show the user the defaults in `config.ts`: `MIN_EMPLOYEES` is the size cutoff and `SUMMARY_INSTRUCTIONS` is the prompt for the summary.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `zapier-tables` to the user's Zapier Tables connection and `slack` to their Slack connection. `ai` runs on AI by Zapier's managed credentials and needs no connection of its own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/new-record.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** before the first test run, inspect the Zapier Tables `new_record` trigger's output with the user's connection. Confirm it delivers `record_id` and the row's values under `new.data`, keyed by the column keys you set in `config.ts`, and fix `workflow.ts` if it doesn't.

## Test it

Point `SLACK_CHANNEL` at a test channel (C…) for the test. The Slack step posts to channels only, so a DM won't work. Run this sample as a draft test (`run_workflow_draft` in Zapier MCP), with `f1` to `f4` replaced by the column keys from `config.ts`:

```json
{
  "record_id": "test-1",
  "new": {
    "data": {
      "f1": "[install-test] Northwind Freight",
      "f2": "1,001-5,000",
      "f3": "Northwind Freight is a logistics company with 40 dispatch offices. Their operations team used to copy every delivery exception from email into a spreadsheet and chase drivers by phone. They built a Zap that logs each exception to Zapier Tables and posts it to the right dispatch channel in Slack. Exceptions now reach a dispatcher in under 5 minutes instead of about 2 hours.",
      "f4": "https://example.com/stories/northwind-freight"
    }
  }
}
```

Confirm the post shows the company, "1,001-5,000 employees", a summary that uses only the story's facts, a "Good for" line and the link. Run it again with `f2` set to `"120"` and confirm the run ends with `"skipped": true` and nothing posts. Put `SLACK_CHANNEL` back before publishing.

## Notes

- Each story over the cutoff makes one AI by Zapier call. The story text goes to AI by Zapier.
- The Zap posts when a row is added. A story added before its employee count is filled in gets skipped, so add the count with the rest of the row.
