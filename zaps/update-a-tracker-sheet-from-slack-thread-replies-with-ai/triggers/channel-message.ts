// What starts the zap: a new message in the team's channel. Thread replies come through this trigger too; the
// workflow keeps only those and skips top-level posts.
export default {
  app: "slack",
  event: "channel_message",
  connection: "slack",
  params: {
    // Ask the user which channel the tracked work is discussed in, then look up its ID (C…) with their Slack
    // connection.
    channel: "REPLACE_SLACK_CHANNEL_ID",
    // Status changes come from people, so bot replies (including other zaps) don't start it.
    listen_for_bots: false,
    raw: "no",
  },
};
