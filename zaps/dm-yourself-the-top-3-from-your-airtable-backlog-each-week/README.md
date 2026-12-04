# DM yourself the top 3 from your Airtable backlog each week

Start Monday knowing what to work on. The Zap ranks your Airtable backlog by the number you already track, like estimated sign-ups or a priority score, and sends you the top 3 in Slack with a link to each record.

**Apps:** Airtable, Slack, Schedule by Zapier

**Based on:** a Zap Jessica Lau built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-the-top-3-from-your-airtable-backlog-each-week

The agent follows `SKILL.md`: it asks you for your backlog table, the field that ranks it and where the picks should go, then builds, tests and turns on the Zap in your account.

To claim picks by replying, like "I'll take 1 and 3", add [Claim your weekly Airtable picks by replying in Slack, with AI](https://github.com/zapier/awesome-zaps/tree/main/zaps/claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai). It sets those records to In progress, and it needs the picks in a Slack channel of your own instead of a DM.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **A midweek check:** a second run on Wednesday to see what's moved.
- **A sentence on why each one:** an AI step that adds a line on why each pick matters this week, from a notes field.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including which records count as the backlog and how many picks to send; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`airtable`, `slack`)
- `triggers/`: what starts it
