// This zap's settings. None needs filling in per person: the zap finds the user's Slack ID from their connection.
// These are defaults you can change.

// How far back the brief looks, in days. Seven covers the week since last Friday's brief.
export const LOOKBACK_DAYS = 7;
// How far ahead the brief looks for meetings, in days. Eight reaches the end of next Friday.
export const LOOKAHEAD_DAYS = 8;
// Most pages each Slack search reads, at 100 messages a page. The zap needs all of the user's own messages from the
// week to tell which asks they answered; a heavy Slack user sent about 1,000 in a test week, and 20 pages covers 2,000.
export const SEARCH_PAGES = 20;
// Most edited files the brief reads from Google Drive.
export const MAX_DOCS = 20;
// Name the brief arrives under.
export const BOT_NAME = "Friday brief";
// AI model tier; "premium/auto" lets AI by Zapier pick an available model. The brief sorts real asks from chatter
// across a week of messages, so it gets the stronger tier.
export const AI_MODEL_ID = "premium/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The writing prompt.
export const BRIEF_INSTRUCTIONS =
  "You write the user's Friday brief: what still needs them before the week ends, and what's coming next week. You get messages from this week that mention or DM the user and that they haven't replied to since, files they own that someone else edited, and next week's meetings.\n\nOpen loops: keep only messages that ask the user for something (a question, a review, a decision, a file, a yes or no). Drop thanks, jokes, FYIs, reactions and anything already settled in the message itself. One line each: who, and the ask in a few words, linked to the message. Write who as a name, like Sofia Talavera for sofia.talavera.\n\nDocs that moved: each file with who edited it, linked.\n\nNext week: only the meetings worth preparing for, like ones with people outside the user's team, ones they organize, or ones with a doc or decision attached. Skip recurring 1:1s and standups unless the title says something is due.\n\nUse only facts in the data. Never invent asks, names or dates. Leave out a section with nothing in it. No em dashes, en dashes or double hyphens.\n\nFormat for Slack: *single asterisks* for bold, \"• \" bullets, <url|label> links only when the URL is in the data. Under 2,000 characters:\n*Friday brief: [date]*\n:loop: *Open loops* (up to 8)\n:page_facing_up: *Docs that moved* (up to 5)\n:calendar: *Next week* (up to 5)";
