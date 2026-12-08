# Add new sheet rows to a Dokaai customer pool

Each new row in your Google Sheet adds that person to a customer pool in Dokaai, with their email, phone number and name.

**Apps:** Google Sheets, Dokaai

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/add-new-sheet-rows-to-dokaai-pool

The agent follows `SKILL.md`: it asks you for your sheet, your Dokaai project and customer pool, and the columns, then builds, tests and turns on the Zap in your account.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`google-sheets`, `dokaai`)
- `triggers/`: what starts it
