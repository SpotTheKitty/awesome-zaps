// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // Ask the user where alerts go: their own Slack member ID for a DM (look it up with their Slack connection), or a channel's ID (C…) for a team.

// What's worth an alert, in plain words. The AI checks every new feed item against it, so say what doesn't count too.
// The default matches the default feeds in triggers/new-feed-item.ts: new AI models from six labs.
export const WATCH_FOR =
  "A new AI model that a lab has released for people to use, in its apps or through its API. Leaks and rumors about models that aren't out yet don't count.";
// Optional: why the user follows this, in a sentence, like "We test new models in our product the week they launch."
// When it's set, each alert adds a line on what the post means for them. Leave it empty for alerts without that line.
export const WHY_IT_MATTERS = "";
// Characters of each item's text the AI reads. Feed items are usually short; a longer one is cut from the end.
export const MAX_ITEM_CHARS = 4000;
// Name the alerts post under.
export const BOT_NAME = "Feed watch";
// AI by Zapier model tier. One short judgment per item, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";
