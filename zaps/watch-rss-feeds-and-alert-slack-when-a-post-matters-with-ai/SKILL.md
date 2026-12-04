---
name: watch-rss-feeds-and-alert-slack-when-a-post-matters-with-ai
description: Build a Zap on Zapier that watches up to 10 RSS or Atom feeds and has AI by Zapier check each new item against a plain-language rule for what's worth an alert, then sends only the matches to Slack as a DM or a channel post with a one-line headline and the link. It ships set up to alert on new AI model releases from six labs; the feeds and the rule can be swapped for competitor launches, status pages, GitHub releases, regulator updates or anything else with a feed. Use when someone follows sources that post far more than they need to see.
license: MIT
metadata:
  author: zapier
  summary: "Pick the feeds you follow and say in plain words what's worth an alert. AI checks every new post and sends you only the ones that match. The Zap starts out watching six AI labs for new model releases."
  apps: "RSS by Zapier, Slack, AI by Zapier"
  category: "Personal Productivity"
  job: "News content feeds"
---

# Watch RSS feeds and alert Slack only when a post matters, with AI

The Zap's code lives at https://github.com/zapier/awesome-zaps/tree/main/zaps/watch-rss-feeds-and-alert-slack-when-a-post-matters-with-ai. Read the files there if this skill was installed on its own.

## What it does

1. **Trigger:** a new item appears in any of the feeds in `triggers/new-feed-item.ts` (`rss`, `multi_feed`, up to 10 RSS or Atom URLs). The defaults are AI Tracker's new-model feeds for OpenAI, Anthropic, Google, DeepSeek, Moonshot AI and Z.ai.
2. **AI by Zapier** reads the item's title, link and text (up to `MAX_ITEM_CHARS`) and decides whether it fits `WATCH_FOR`. When it does, it writes a one-line headline. When `WHY_IT_MATTERS` is set, it adds a sentence on what the item means for the user.
3. **Slack** gets each match as a DM or a channel post from `BOT_NAME`: the headline linked to the item, and the why line when there is one. Items that don't match send nothing.

## Ask the user

Each `REPLACE_…` value is set per person. Resolve names to IDs with the user's own connections; don't ask them to paste an ID you can look up.

| Setting         | Where       | What goes there                                                                                                                |
| --------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `SLACK_CHANNEL` | `config.ts` | Where alerts go: their own Slack member ID for a DM, or a channel's ID (C…) for a team. Look it up with their Slack connection |

Then ask what they want to watch. If it's new AI models, the defaults work as they are. Otherwise, set the feeds in `triggers/new-feed-item.ts` and rewrite `WATCH_FOR` in `config.ts` together, since the rule only works on what the feeds carry. Write the rule in their words, and include what doesn't count, since that's what keeps the alerts quiet. Ask why they follow it, in a sentence, and put that in `WHY_IT_MATTERS` if they'd like the extra line. Some starting points:

| Watching for           | Feeds                                                                                            | A `WATCH_FOR` to start from                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Competitor launches    | Each competitor's blog or changelog feed (try `/feed`, `/rss` or `/changelog.xml` on their site) | A new product, feature or pricing change. Hiring news, webinars and event recaps don't count |
| Tools they depend on   | The tool's status page feed (most status pages link one)                                         | An outage or incident that affects the features we use. Scheduled maintenance doesn't count  |
| Libraries in the code  | `https://github.com/<owner>/<repo>/releases.atom` for each repo                                  | A release with a breaking change or a security fix. Patch releases with neither don't count  |
| Rules in their field   | Their regulator's news feed, or a Federal Register search feed                                   | A new or proposed rule that affects our industry. Comment deadlines on old rules don't count |
| People asking for help | A subreddit's feed (`https://www.reddit.com/r/<name>/new/.rss`)                                  | Someone asking which tool to use for a problem we solve. Memes and job posts don't count     |

Check that each feed URL returns a feed before building: open it and look for an RSS or Atom document, not a web page.

## Build it

Build with Zapier MCP. If the user wants the Zap kept in their project, copy this folder into `zaps/` there first, then deploy those files. No Zapier MCP tools? Read https://docs.zapier.com/mcp/get-started/quickstart.md and follow the page for the app you are running in to get the user connected, then continue with this build.

1. **Accounts:** bind `slack` to the user's Slack connection. `rss` and `ai` need no account of their own.
2. **Source:** publish `workflow.ts` and `config.ts`, with each `REPLACE_…` replaced by the user's answer. `triggers/new-feed-item.ts` and `connections/` are settings, not code: set the workflow's trigger and connection bindings from them. The trigger file names the app by its slug; for the trigger's `selected_api`, call `search_triggers` with that slug, find the row whose `key` is the trigger's `event`, and use `<app_key>@<app_version>` from it.
3. **Build guide:** load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it to create, test and publish the workflow.
4. **Fields:** sample the RSS trigger on the user's feeds and inspect the AI by Zapier `get_completion` action and the Slack `direct_message` and `channel_message` actions before the first test run. Feeds differ in where they put an item's text, so confirm the sample has `title` and `link` and one of `content`, `description` or `summary`, and fix any key in `workflow.ts` that doesn't match.

## Test it

Run a draft test (`run_workflow_draft` in Zapier MCP) with `SLACK_CHANNEL` set to the user's own member ID, so alerts arrive as a DM only they see. Use two recent items from the user's own feeds: one that should match `WATCH_FOR` and one that shouldn't. For the defaults, a new-model item and a leak item from the same feed work:

```json
{
  "title": "New model: example-model-2 (Example Lab)",
  "link": "https://example.com/example-model-2",
  "summary": "example-model-2 is out in Example Lab's API models."
}
```

Confirm the matching item arrives as a DM with a headline that names the model and a link that opens the item, and that the other run ends with `"matched": false` and sends nothing. Then set `SLACK_CHANNEL` to where the user wants alerts. The user deletes the test DM, not the agent.

## Notes

- Each new feed item makes one AI by Zapier call, so a feed that posts 50 items a day makes 50. Pick narrow feeds (a changelog over a whole blog, a search feed over a whole subreddit) to keep the count down.
- The AI judges only what the feed carries: the title, the link and the item's text. It doesn't open the link, so a feed that sends titles only gets judged on titles.
- The default feeds come from AI Tracker (`live.aitracker.bot`), a third-party site. If they stop updating, the labs' own blog or changelog feeds can replace them.
- An item's title, link and text go to AI by Zapier, and each match's headline goes to Slack.
