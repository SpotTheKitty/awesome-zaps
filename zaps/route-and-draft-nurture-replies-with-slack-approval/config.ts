// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SENDER_EMAIL = "REPLACE_SENDER_EMAIL"; // Ask the user which Gmail address the nurture emails come from and replies go out from (the address of their Gmail connection).
export const APPROVAL_CHANNEL_ID = "REPLACE_APPROVAL_CHANNEL_ID"; // Ask the user which Slack channel gets the drafts to approve, then look up its ID (the C… ID) with their Slack connection.
export const PRODUCT_CONTEXT = "REPLACE_PRODUCT_CONTEXT"; // Ask the user for a short paragraph on what they sell, who it's for, the self-serve next step (signup or docs link) and how to book a call. The draft uses only these facts.

// How replies should sound. Edit this to match the person sending them.
export const REPLY_VOICE =
  "Friendly, direct and helpful. Plain words, short sentences, no hype. First person, as the person who sent the nurture email.";

// Model both AI steps use. "standard/auto" lets Zapier pick an account-usable model in that tier.
export const MODEL_ID = "standard/auto";

// The Salesforce object and email field the sender is looked up by. Change them if leads live in another object.
export const SALESFORCE_OBJECT = "Contact";
export const SALESFORCE_EMAIL_FIELD = "Email";

// Slack reaction names (no colons) that approve or skip a draft.
export const APPROVE_REACTION = "white_check_mark";
export const DECLINE_REACTION = "x";

// Checks the approval message every 15 minutes for up to 24 hours, then gives up without sending.
export const POLL_INTERVAL_SECONDS = 15 * 60;
export const MAX_POLLS = 96;
