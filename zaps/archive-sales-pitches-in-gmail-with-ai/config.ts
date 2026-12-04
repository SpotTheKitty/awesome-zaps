// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // Ask the user where the daily list goes: their own Slack member ID for a DM (look it up with their Slack connection), or a channel only they read.
export const MY_DOMAIN = "REPLACE_MY_DOMAIN"; // The domain of the user's work email, like example.com. Email from it is never checked, so a coworker's note can't be archived.
export const TIMEZONE = "REPLACE_TIMEZONE"; // The user's timezone as an IANA name, like America/New_York. It decides which hourly run sends the list.

// Which inbox emails the AI checks, in Gmail search syntax. The phrases are ones pitches tend to use; add the ones
// that fill the user's inbox. The zap adds the time window and leaves out MY_DOMAIN.
export const PITCH_QUERY =
  'in:inbox -category:promotions -from:me ("following up" OR "checking in" OR "touch base" OR "bumping" OR "quick call" OR "demo" OR "pricing" OR "partnership" OR "podcast")';
// Each run checks email from this many minutes back. A little longer than the hourly trigger, so a late run doesn't miss mail.
export const WINDOW_MINUTES = 75;
// Most emails one run checks. A busier hour gets the newest ones.
export const MAX_EMAILS = 25;
// The Gmail label archived pitches go under. The zap creates it if it doesn't exist.
export const PITCH_LABEL = "Pitches";
// The hour (0 to 23, in TIMEZONE) whose run also sends the list of the last day's pitches. 15 is the 3:30 PM run.
export const DIGEST_HOUR = 15;
// Most pitches the list shows. The rest are counted.
export const MAX_LISTED = 30;
// Name the list posts under.
export const BOT_NAME = "Pitch filter";
// AI model tier; "standard/auto" is enough for sorting by sender, subject and preview.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The sorting prompt. It sees each email's id, sender, subject and preview.
export const SORT_INSTRUCTIONS =
  "You find cold sales and vendor pitches in someone's inbox so they can be archived. You get the emails as JSON, each with id, from, subject and snippet.\n\nA pitch is unsolicited outreach that sells the user something: a product, a service, a demo, an agency, a podcast or sponsorship spot, or a follow-up to an earlier pitch they never answered.\n\nThese are never pitches: a customer, coworker or partner writing about real work, anything that looks like a reply in a conversation the user started, receipts and account notices, calendar invites, and newsletters they signed up for.\n\nReturn the ids of the pitches, separated by commas, ids only. When you aren't sure, leave the email out. Return nothing if there are none.";
