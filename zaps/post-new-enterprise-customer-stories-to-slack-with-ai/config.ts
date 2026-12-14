// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL_ID"; // Ask the user which Slack channel the team watches for new stories, then look up its ID (C…) with their Slack connection.

// Each column's key in the table. Ask the user which column holds each one, then look up its key with their
// Zapier Tables connection.
export const COMPANY_COLUMN = "REPLACE_COMPANY_COLUMN"; // The customer's company name.
export const EMPLOYEES_COLUMN = "REPLACE_EMPLOYEES_COLUMN"; // The company's employee count, as a number or a range like "1,001-5,000".
export const STORY_COLUMN = "REPLACE_STORY_COLUMN"; // The story itself, or the notes it was written from.
export const LINK_COLUMN = "REPLACE_LINK_COLUMN"; // The link to the published story or its doc. Use "" if the table has none.

// Stories from companies smaller than this are skipped. A range counts by its lower number.
export const MIN_EMPLOYEES = 500;
// Name the post is sent under.
export const BOT_NAME = "Customer stories";
// AI by Zapier model tier. One short summary per story, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";

// The prompt for the summary. The company, its size and the story are added to it.
export const SUMMARY_INSTRUCTIONS = `You write a short Slack post telling a sales and marketing team that a new customer story is ready to use. You get the company, its employee count and the story or the notes it was written from.

Write two things:
- summary: two or three plain sentences on what the customer does, what they built or changed, and the result. Use only facts and numbers that are in the story. If it gives no result, say what they built and leave the result out.
- best_for: one line on which conversations the story fits, for example "Prospects in financial services who are moving approval work off email". Base it on the story's industry, team and use case.

Plain text: no markdown, hashtags, emojis or links.`;
