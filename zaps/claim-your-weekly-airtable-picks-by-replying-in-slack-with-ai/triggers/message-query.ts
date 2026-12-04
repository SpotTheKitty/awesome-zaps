// What starts the zap: a new message that matches a Slack search. The search finds the user's own thread replies
// in the picks channel. Slack search doesn't index bot messages, so the zap's own replies don't start it.
export default {
  app: "slack",
  event: "message_query",
  connection: "slack",
  params: {
    // "in:<#C…> is:thread", with the ID of the public channel the weekly picks go to (the weekly zap's SLACK_CHANNEL).
    // A DM doesn't work: the Slack connection can't read DM history, so the zap couldn't read the picks.
    query: "REPLACE_REPLY_QUERY",
    raw: "no",
  },
};
