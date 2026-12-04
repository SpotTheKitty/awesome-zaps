// What starts the zap: a new message posted to the requests channel.
export default {
  app: "slack",
  event: "channel_message",
  connection: "slack",
  params: {
    // Ask the user which channel requests are posted in, then look up its ID (C…) with their Slack connection. The same value as SLACK_CHANNEL_ID in config.ts.
    channel: "REPLACE_SLACK_CHANNEL_ID",
    // Requests often arrive from a form or another Zap posting as a bot. The zap skips thread replies, so its own replies don't start it again.
    listen_for_bots: true,
    raw: "no",
  },
};
