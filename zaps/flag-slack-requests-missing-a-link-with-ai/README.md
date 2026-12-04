# Flag Slack requests missing a link with AI

When a request in your Slack channel is missing the link it needs, like an event promo with no sign-up page, AI by Zapier catches the gap. The Zap adds a reaction to the request and asks the person who sent it for the link in the thread.

**Apps:** Slack, AI by Zapier

**Based on:** a Zap Bella Rose Mortel built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/flag-slack-requests-missing-a-link-with-ai

The agent follows `SKILL.md`: it asks you for your requests channel and which requests need a link, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Check for more than links:** a missing due date, brief or asset, by rewriting what the AI checks for in `config.ts`.
- **Clear the flag:** a second Zap that removes the reaction when a link shows up in the thread.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including what needs a link and what counts as one; the `REPLACE_…` values are filled in for each person
- `connections/`: the account it uses (`slack`)
- `triggers/`: what starts it
