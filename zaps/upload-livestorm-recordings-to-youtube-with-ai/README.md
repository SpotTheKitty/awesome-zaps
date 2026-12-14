# Upload Livestorm recordings to YouTube with AI

After a webinar, the recording waits in Livestorm until someone has time to write a description and upload it to YouTube. This Zap uploads it as unlisted when the session ends, with a description and tags AI by Zapier writes from the event's registration page. It skips rehearsals, and it DMs you the link in Slack so you can check the video before you make it public.

**Apps:** Livestorm, YouTube, Slack, AI by Zapier

**Based on:** a Zap Ryan McCready built at Zapier

## Install

This folder is a Zap template. Paste this into your AI agent:

> Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/upload-livestorm-recordings-to-youtube-with-ai

The agent follows `SKILL.md`: it asks which YouTube channel the recordings go to, then builds, tests and turns on the Zap in your account.

## Make it yours

Ask your agent to add any of these once the basic version works:

- **Describe what happened:** write the description from the session's transcript instead of the registration page, so it covers what the speakers showed.
- **Add a thumbnail:** upload the event's cover image as the video's thumbnail.
- **Share the link:** post it to your team's channel or save it to the spreadsheet where you track your webinars.

## Files

- `SKILL.md`: what the agent asks, builds and tests
- `workflow.ts`: the Zap's code
- `config.ts`: its settings, including the rehearsal cutoff, the wait for the recording and the description prompt; the `REPLACE_…` value is filled in for each person
- `connections/`: the accounts it uses (`livestorm`, `youtube`, `slack`)
- `triggers/`: what starts it
