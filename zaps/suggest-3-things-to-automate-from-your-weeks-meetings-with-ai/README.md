# Suggest 3 things to automate from your week's meetings, with AI

It's hard to think of something to automate when you sit down to try. Every Friday morning, AI by Zapier reads the week's Granola notes and calendar and sends you a Slack DM with 3 small jobs a Zap could take off your plate. Each one names the meeting it came from and gives you a prompt to paste into your AI tool to build it.

**Apps:** Granola, Google Calendar, Slack, AI by Zapier, Schedule by Zapier

**Needs:** Granola Business or Enterprise. The free plan has no API access, and the Zap reads your notes through Granola's API.

**Based on:** a Friday prompt Kate Cavaleri runs at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/suggest-3-things-to-automate-from-your-weeks-meetings-with-ai

The agent follows `SKILL.md`: it asks for a Granola API key and when on Friday you want the ideas, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Add what you sent in Slack this week,** for work that never comes up in a meeting.
- **Keep the ideas in a Zapier Table** with a column for the ones you built, and have the AI skip those next time.
- **A team version** that reads a shared Granola folder and posts the ideas to your team's channel.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including how far back it reads, how many ideas it sends and the prompt
- `connections/`: the accounts it uses (`google-calendar`, `slack`, `ai`)
- `triggers/`: what starts it
