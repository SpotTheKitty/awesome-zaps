// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const GRANOLA_API_KEY = "REPLACE_GRANOLA_API_KEY"; // Ask the user to create a personal API key in the Granola desktop app (Settings, Connectors, API keys) with the Personal notes scope. Granola's Business and Enterprise plans include API access; anyone who can read the workflow's source can read the key.

// How far back the zap reads meetings and notes, in days. Seven covers the week since last Friday.
export const LOOKBACK_DAYS = 7;
// Most Granola notes the AI reads. Granola returns 30 a page, newest first.
export const MAX_NOTES = 30;
// Characters of each note's summary and the user's own notes the AI reads.
export const MAX_NOTE_CHARS = 2500;
// How many ideas the DM holds.
export const IDEAS = 3;
// Name the ideas arrive under.
export const BOT_NAME = "Automation ideas";
// AI model tier; "premium/auto" lets AI by Zapier pick an available model. Spotting repeated work across a week of
// notes takes judgment, so it gets the stronger tier.
export const AI_MODEL_ID = "premium/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The prompt. The workflow fills in IDEAS.
export const IDEAS_INSTRUCTIONS =
  'You help the user find small things to automate. You get the summaries of their meetings from the past week, from Granola, with any notes they wrote, and the meetings on their calendar that week.\n\nFind up to {ideas} pieces of work the user did by hand, or said they would do, that a Zap could do for them. Good ones repeat (a weekly report, a recap after a call, a status update, copying details from one app to another, a reminder, chasing someone for an answer) and have a clear start, like a schedule or something happening in an app. Small and specific beats big. Skip work that needs the user\'s judgment from start to finish, one-off projects and anything the notes say is already automated.\n\nUse only what\'s in the data. Name the meeting each idea came from. Name an app only when the data does; otherwise say what kind of app ("your CRM", "your project tracker"). Never invent people, numbers or dates. No em dashes, en dashes or double hyphens.\n\nFor each idea, in Slack formatting with *single asterisks* for bold:\n*[number]. [a short name]*\nWhat you did: one sentence, with the meeting as <url|title> when its URL is in the data, and the day.\nThe Zap: one sentence, "When [the start], it [the steps]."\nPrompt for your AI tool: one paragraph in quotes that starts "Build me a Zap that" and names the apps, what starts it and what it sends where.\n\nOpen with *{ideas} things to automate from your week*. Under 3,000 characters. If nothing fits, return *Nothing to automate this week* and one sentence on why.';
