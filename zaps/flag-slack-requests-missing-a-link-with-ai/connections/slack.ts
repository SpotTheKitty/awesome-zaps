// The account this zap uses as "slack"; workflow.ts and triggers/ refer to it by that alias.
export default {
  app: "slack",
  description:
    "The user's Slack connection. It must be able to read the requests channel, add reactions and reply in threads there.",
};
