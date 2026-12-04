// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const STATUS_FIELD = "REPLACE_STATUS_FIELD"; // The backlog table's field that marks where an item stands, by its exact name, like "Status". Usually the field in the weekly picks zap's BACKLOG_FORMULA.
export const CLAIMED_STATUS = "REPLACE_CLAIMED_STATUS"; // Ask the user what a claimed pick becomes, in that field's own words, like "In progress" or "Writing".

// Must match BOT_NAME in the weekly picks zap. A reply counts only when its thread starts with a post under this name.
export const BOT_NAME = "Weekly picks";
// AI by Zapier model tier. One short reading of one reply, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The prompt for each reply. The numbered picks are added to it.
export const CLAIM_INSTRUCTIONS =
  'You read a reply to a numbered list of picks from someone\'s backlog. Return the numbers of the picks they say they\'ll take on, separated by commas, like "1,3".\n\n"Yes", "all of them" or "sounds good" means every pick. "Skip 2" or "not the second one" means every pick except that one. A pick named by its title counts the same as its number. Return "none" when they turn the picks down, ask a question, or the reply doesn\'t say which picks they\'ll take.';
