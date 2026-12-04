// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which Google Sheet is the tracker, then look up its ID with their Google Sheets connection.
export const SHEET_NAME = "REPLACE_SHEET_NAME"; // The name of the tab that holds the tracker, as it appears on the tab.

// The column (letter) where each row keeps the link to its Slack thread. Any link to the thread or to a reply in it works.
export const LINK_COLUMN = "C";
// The column (letter) the zap writes the new status to.
export const STATUS_COLUMN = "D";
// The statuses the tracker uses, in the order work moves through them. The AI only ever picks one of these, so they
// must match the tracker's own words exactly.
export const STATUSES = [
  "Drafting",
  "In review",
  "Needs revisions",
  "Approved",
  "Published",
];
// AI by Zapier model tier. One short judgment per reply, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The prompt for each reply. The statuses and the row's current status are added to it.
export const STATUS_INSTRUCTIONS =
  "You keep a team's work tracker in step with its Slack threads. You get one new reply from a thread about a tracked piece of work, the piece's current status, and the statuses the tracker uses.\n\nPick a new status only when the reply clearly moves the work: someone hands it off for review, approves it, sends it back for changes, or says it's live. Questions, comments, thanks and small talk don't move it, and neither does a plan for later (\"I'll review tomorrow\"). When the reply doesn't clearly move the work, or the status it points to is the current one, pick No change.";
