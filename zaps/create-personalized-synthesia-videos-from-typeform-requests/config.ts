// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SENDER_COMPANY = "REPLACE_SENDER_COMPANY"; // Ask the user which company the videos come from. Every brief names it as the sender.
export const BRAND_GUIDANCE = "REPLACE_BRAND_GUIDANCE"; // Ask the user for their brand in a sentence or two: colors as hex codes, typeface and overall look. It goes into every brief.
export const SYNTHESIA_WORKSPACE_ID = "REPLACE_SYNTHESIA_WORKSPACE_ID"; // Look up with the user's MCP Client connection to Synthesia: run the whoami tool and ask which workspace if it lists more than one.
export const SPREADSHEET_ID = "REPLACE_SPREADSHEET_ID"; // Ask the user which sheet logs the requests, then look up its ID (the long ID in the sheet's URL) with their Google Sheets connection.

// Worksheet (tab) ID; the first tab is "0".
export const WORKSHEET_ID = "0";
// Written into every brief. Change it to the language and spelling the recipients use.
export const VIDEO_LANGUAGE = "US English";
// Seconds between video status checks. Syren's status tool also waits up to about 15 seconds on each check.
export const STATUS_CHECK_SECONDS = 30;
// Status checks before the run gives up; 45 covers a 15-minute Syren turn with time to spare.
export const MAX_STATUS_CHECKS = 45;
// Seconds between share link checks.
export const PUBLISH_CHECK_SECONDS = 10;
// Share link checks before the run gives up. A share link can take up to a minute.
export const MAX_PUBLISH_CHECKS = 30;
