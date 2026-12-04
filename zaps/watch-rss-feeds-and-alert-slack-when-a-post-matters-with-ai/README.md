# Watch RSS feeds and alert Slack only when a post matters, with AI

Pick the feeds you follow and say in plain words what's worth an alert. AI by Zapier checks every new post and sends you only the matches in Slack, each as one line with the link. The Zap starts out watching six AI labs for new model releases.

**Apps:** RSS by Zapier, Slack, AI by Zapier

**Based on:** a Zap Deb Tennen built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/watch-rss-feeds-and-alert-slack-when-a-post-matters-with-ai

The agent follows `SKILL.md`: it asks you what you want to watch and where alerts should go, then builds, tests and turns on the Zap in your account.

## Make it yours

Out of the box, the Zap alerts you to new AI models. Point it at other feeds and rewrite the rule to watch something else:

- **Competitor launches:** their changelog feeds, with a rule for new features and pricing changes.
- **Outages in tools you use:** their status page feeds, with a rule that skips scheduled maintenance.
- **Library releases:** GitHub's release feed for each repo, with a rule for breaking changes and security fixes.

Ask your agent to add either of these once the basic version works:

- **One digest a day** instead of an alert per post, collected in a Zapier Table and sent each morning.
- **A team channel** with a short note on why each post matters to the team.

## Files

- `SKILL.md`: what the agent asks, builds and tests, with more starting points
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the rule for what's worth an alert; the `REPLACE_…` values are filled in for each person
- `connections/`: the accounts it uses (`slack`, `ai`)
- `triggers/`: what starts it, including the feeds
