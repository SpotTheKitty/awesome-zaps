// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_CHANNEL_ID = "REPLACE_SLACK_CHANNEL_ID"; // Ask the user which channel requests are posted in, then look up its ID (C…) with their Slack connection. The trigger watches it and the reactions and replies go there.

// Which requests need a link before the team can act on them. The AI checks each new request against this.
export const NEEDS_A_LINK =
  "Requests to promote an event, webinar, workshop or other live session. They need a link where people sign up or register.";
// What counts as a usable link. Add "with UTM parameters" here if your team tracks links that way.
export const USABLE_LINK =
  "A full URL to the sign-up, registration or event page. A link to an internal doc, a calendar invite or a placeholder like TBD doesn't count.";
// Name the thread replies post under, so people can tell the ask came from the zap.
export const BOT_NAME = "Link check";
// Emoji name (without colons) added to a flagged request, so the channel can see which ones are waiting on a link.
export const FLAG_EMOJI = "link";
// AI by Zapier model tier. One short judgment per message, so the standard tier is enough.
export const MODEL_ID = "standard/auto";
