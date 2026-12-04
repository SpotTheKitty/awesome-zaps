# Claim your weekly Airtable picks by replying in Slack, with AI

Reply to your weekly picks in Slack the way you'd answer a teammate, like "I'll take 1 and 3" or "all but the podcast one." AI by Zapier reads the reply and sets those Airtable records to In progress, then confirms in the thread.

It works on the picks from [DM yourself the top 3 from your Airtable backlog each week](https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-the-top-3-from-your-airtable-backlog-each-week), so install that one first. To claim by reply, the picks go to a Slack channel of your own instead of a DM, because the Zap can't read the thread in a DM.

**Apps:** Slack, Airtable, AI by Zapier

**Based on:** a Zap Jessica Lau built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/claim-your-weekly-airtable-picks-by-replying-in-slack-with-ai

The agent follows `SKILL.md`: it asks you for your picks channel and what a claimed pick should become in Airtable, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Swap a pick:** a reply like "swap 2 for the onboarding video" finds that record in the backlog and claims it instead.
- **More picks on request:** a reply of "more" posts the next three from the backlog.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the prompt that reads your reply; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`slack`, `airtable`, `ai`)
- `triggers/`: what starts it
