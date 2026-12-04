# Archive sales pitches in Gmail with AI

Every hour, AI by Zapier finds the cold sales and vendor pitches in your Gmail inbox and archives them under a Pitches label. At 3:30 PM you get a Slack DM listing the last day's pitches, so you can move back anything it got wrong.

**Apps:** Gmail, Slack, AI by Zapier, Schedule by Zapier

**Based on:** a Zap Maranda Borchert built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/archive-sales-pitches-in-gmail-with-ai

The agent follows `SKILL.md`: it asks you for your work domain, your timezone and where the daily list should go, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Log every pitch to a Google Sheet,** with the sender and date, to see which vendors keep coming back.
- **Draft a polite no** in Gmail for pitches from a sender who has written three times.
- **Label only at first:** label pitches without archiving them for a week, then turn archiving on once you trust it.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the Gmail search, the label, the list time and the prompt that picks pitches; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`gmail`, `slack`, `ai`)
- `triggers/`: what starts it
