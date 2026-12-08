---
name: add-new-sheet-rows-to-dokaai-pool
description: Build a Zap on Zapier that adds each new row of a Google Sheets list to a customer pool in Dokaai, with the person's email, phone number and name. Use when a team collects contacts in a sheet, such as sign-ups, event attendees or imported leads, and wants them in Dokaai without copying them over by hand.
license: MIT
metadata:
  author: zapier
  summary: "Each new row in your Google Sheet adds that person to a customer pool in Dokaai, with their email, phone number and name."
  apps: "Google Sheets, Dokaai"
  category: "Marketing"
  job: "Lead management"
  keywords: "campaigns, notifications, subscribers"
---

# Add new sheet rows to a Dokaai customer pool

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/add-new-sheet-rows-to-dokaai-pool. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new row is added to the bottom of the sheet you set (`google-sheets`, `new_row_notify_hook`).
2. **Workflow** reads the customer ID from the customer ID column. A row without one is skipped and nothing is written.
3. **Dokaai** adds the customer to the pool you set (`add_customers_to_pool`), with the email, phone number and name from the row. Empty cells are left out.

Only new rows are added. Editing a row later does not run the Zap again, and the Zap never removes anyone from the pool.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting          | Where                                                               | What goes there                                                                                                          |
| ---------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `SPREADSHEET_ID` | `config.ts`, and `spreadsheet` in `triggers/new-row-notify-hook.ts` | The sheet that lists the people to add: look up its ID (the long ID in its URL) with the user's Google Sheets connection |
| `WORKSHEET_ID`   | `config.ts`, and `worksheet` in `triggers/new-row-notify-hook.ts`   | The tab that lists the people to add: look up its ID with the same connection                                            |
| `PROJECT_ID`     | `config.ts`                                                         | The Dokaai project the customers belong to: look up its ID with the user's Dokaai connection                             |
| `POOL_ID`        | `config.ts`                                                         | The customer pool the people join: look up its ID from `PROJECT_ID` with the same connection                             |

Use the same sheet and tab values in both places, or the trigger and the Zap will work on different sheets.

Also review the defaults with the user:

- `CUSTOMER_ID_COLUMN`: the column with a unique ID for each person, `COL$A` for column A. Dokaai uses it to tell customers apart.
- `EMAIL_COLUMN`, `PHONE_COLUMN`, `NAME_COLUMN`: the columns with the email, phone number and name, `COL$B`, `COL$C` and `COL$D` by default. Map the user's headers to their column letters. A column the sheet doesn't have can stay as it is; its value is simply empty.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `google-sheets` to the user's Google Sheets connection for the account that owns the sheet, and `dokaai` to the user's Dokaai connection.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/new-row-notify-hook.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is `new_row_notify_hook`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** inspect the trigger's fields and the `add_customers_to_pool` action with the user's connections before the first test run, and fix any key in `workflow.ts` that doesn't match.

## Test it

Run this sample as a draft test (`run_workflow_draft` in Zapier MCP), against a pool the user set up for testing:

```json
{
  "id": 2,
  "COL$A": "test-customer-1001",
  "COL$B": "test.customer@example.com",
  "COL$C": "+15555550123",
  "COL$D": "Test Customer"
}
```

Confirm that Dokaai now lists `test-customer-1001` in the pool, with that email, phone number and name. The user removes the test customer, not the agent.

## Notes

- Once the Zap is published and its trigger is active, every new row with a customer ID is added to the pool. Keep the sheet to the people you want in Dokaai.
- Dokaai has no triggers on Zapier, so the Zap starts from the sheet.
- Never commit a real spreadsheet ID, worksheet ID, project ID or pool ID.
