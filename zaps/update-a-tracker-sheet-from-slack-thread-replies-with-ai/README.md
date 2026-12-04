# Update a tracker sheet from Slack thread replies with AI

When a reply in a Slack thread moves a piece of work along, like a handoff for review or a send-back for changes, AI by Zapier picks the new status. The Zap writes it to that piece's row in your Google Sheets tracker, so the tracker keeps up with the threads.

**Apps:** Slack, Google Sheets, AI by Zapier

**Based on:** a Zap Nicole Replogle built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/update-a-tracker-sheet-from-slack-thread-replies-with-ai

The agent follows `SKILL.md`: it asks you for your team's channel, your tracker sheet and its statuses, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Confirm in the thread:** a short reply or a reaction when the status changes, so the team sees the tracker moved.
- **Log who moved it:** write the reply's author and date to two more columns.
- **Read the whole thread** when a short reply like "yes" needs the question before it.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the link and status columns, the statuses and the prompt that picks one; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`slack`, `google-sheets`, `ai`)
- `triggers/`: what starts it
