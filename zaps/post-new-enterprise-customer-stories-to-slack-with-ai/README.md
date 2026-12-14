# Post new enterprise customer stories to Slack with AI

A new customer story can sit in a table for weeks before the sales team hears about it. When a story from a company with 500 or more employees is added to your Zapier Tables stories table, this Zap has AI by Zapier summarize it and posts the summary to your team's Slack channel. The post covers what the customer built and what changed for them, with a line on which deals the story fits and a link to it.

**Apps:** Zapier Tables, Slack, AI by Zapier

**Based on:** a Zap Anja Simic built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/post-new-enterprise-customer-stories-to-slack-with-ai

The agent follows `SKILL.md`: it asks which table and channel to use and which columns hold the company, its size and the story, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Route by size:** post stories from companies with 1,000 or more employees to the enterprise sales channel, and the rest to mid-market.
- **Tag the account owner:** look up the company in your CRM and mention its owner in the post.
- **Change the cutoff:** set `MIN_EMPLOYEES` to the size your sales team calls enterprise.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the size cutoff and the summary prompt; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`zapier-tables`, `slack`)
- `triggers/`: what starts it
