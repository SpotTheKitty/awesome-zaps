# Create personalized Synthesia videos from Typeform requests

Someone on your team fills in a short Typeform request, and Synthesia's Syren makes a personalized video for the prospect or customer: a meeting invite, an agenda, a reminder or a follow-up. The requester gets the share link in Slack, and every request is logged in Google Sheets.

**Apps:** Typeform, MCP Client by Zapier (with Synthesia's MCP server), Slack, Google Sheets

**Based on:** a Zap Mayhul Bhuva built at Synthesia

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/create-personalized-synthesia-videos-from-typeform-requests

The agent follows `SKILL.md`: it asks which Typeform form takes the requests, which company the videos come from and what the brand looks like, which Synthesia workspace to use and which sheet logs the requests. Then it builds, tests and turns on the Zap in your account. It needs a paid Synthesia plan with Syren turned on.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`typeform`, `mcp-client-by-zapier`, `slack`, `google-sheets`)
- `triggers/`: what starts it
