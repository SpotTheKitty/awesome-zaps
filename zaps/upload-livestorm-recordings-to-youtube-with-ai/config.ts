// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const SLACK_USER_ID = "REPLACE_SLACK_USER_ID"; // The user's own Slack member ID (U…), looked up with their Slack connection. The new video's link is DMed there.

// YouTube privacy for each upload. "unlisted" lets the user check the video before anyone finds it; they flip it public in YouTube Studio.
export const YOUTUBE_PRIVACY = "unlisted";
// A session with no attendees, or shorter than this, is treated as a rehearsal and skipped.
export const MIN_MINUTES = 10;
// How long to wait after the session ends before looking for the recording. Livestorm takes a while to process it.
export const PROCESSING_WAIT_MINUTES = 45;
// If the recording still isn't ready, look again this many times, this many minutes apart.
export const RECORDING_CHECKS = 5;
export const RECORDING_CHECK_MINUTES = 10;
// Text added to the end of every description, like a link to your site or channel. Leave empty for none.
export const DESCRIPTION_FOOTER = "";
// Name the DM is sent under.
export const BOT_NAME = "Recording upload";
// AI by Zapier model tier. One short rewrite per recording, so the standard tier is enough.
export const AI_MODEL_ID = "standard/auto";
// "0" uses Zapier-managed AI credentials.
export const AI_AUTHENTICATION_ID = "0";

// The prompt for the description and tags. The event's title and registration page copy are added to it.
export const DESCRIPTION_INSTRUCTIONS = `You write the YouTube description for the recording of a webinar that already happened. You get the event's title and the copy from its registration page.

Rewrite the registration copy for someone watching the recording:
- Remove every sign-up line: "save your seat", "register", "join us", "can't attend live", dates and times, "we'll send you the recording".
- Write about the recording in the present or past tense ("In this webinar, X and Y walk through..."), never the future tense.
- Name only people the registration copy names.
- Keep the substance and any "what we cover" list, as short "- " lines.
- Two or three short paragraphs plus the list. Plain text: no markdown, hashtags, emojis or links.

Then pick 5 to 10 YouTube tags: short, lowercase, comma separated, no hashtags and no people's names.`;
