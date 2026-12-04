# DM yourself a Friday brief of what still needs you, with AI

By Friday, the questions people asked you this week are spread across threads and DMs. At noon, AI by Zapier sends you a Slack DM with the ones you haven't answered, each linked to the message. Below them are your Google Docs, Sheets and Slides someone else edited and next week's meetings worth preparing for.

**Apps:** Slack, Google Drive, Google Calendar, AI by Zapier, Schedule by Zapier

**Based on:** a Zap Anja Simic built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/dm-yourself-a-friday-brief-of-what-still-needs-you-with-ai

The agent follows `SKILL.md`: it asks you when you wrap up your week, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Your team's time off next week,** from out-of-office events on a shared calendar.
- **A weekday version:** open loops only, each morning at 10.
- **Unanswered email:** messages in Gmail that ask you something and have no reply from you.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including how far back and ahead it looks and the writing prompt
- `connections/`: the accounts it uses (`slack`, `google-drive`, `google-calendar`, `ai`)
- `triggers/`: what starts it
