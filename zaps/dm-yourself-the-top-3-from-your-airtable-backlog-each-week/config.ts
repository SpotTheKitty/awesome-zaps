// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const AIRTABLE_BASE_ID = "REPLACE_AIRTABLE_BASE_ID"; // Ask the user which Airtable base holds their backlog, then look up its ID (starts with "app") with their Airtable connection.
export const AIRTABLE_TABLE_ID = "REPLACE_AIRTABLE_TABLE_ID"; // The backlog table's ID (starts with "tbl"), looked up with their Airtable connection. The ID, not the name, so each pick can link to its record.
export const SCORE_FIELD = "REPLACE_SCORE_FIELD"; // Ask the user which number field ranks the backlog, like estimated sign-ups, search volume or a priority score. Highest comes first.
export const SLACK_CHANNEL = "REPLACE_SLACK_CHANNEL"; // Ask the user where the picks go: their own Slack member ID for a DM (look it up with their Slack connection), or a channel only they read.

// The field with each item's name, shown as the link text.
export const NAME_FIELD = "Name";
// Which records count as the backlog, as an Airtable formula. The default keeps records whose Status is "Backlog";
// match it to the user's own field and value. An empty string ranks every record in the table.
export const BACKLOG_FORMULA = "{Status} = 'Backlog'";
// How many picks the DM lists.
export const TOP_N = 3;
// Name the picks post under.
export const BOT_NAME = "Weekly picks";
