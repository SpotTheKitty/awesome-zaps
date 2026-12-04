// The account this zap uses as "slack"; workflow.ts refers to it by that alias.
export default {
  app: "slack",
  description:
    "The user's Slack connection. It sends each alert as a DM or posts it to the channel they pick.",
};
