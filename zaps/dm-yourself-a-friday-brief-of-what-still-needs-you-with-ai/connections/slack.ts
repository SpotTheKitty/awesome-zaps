// The account this zap uses as "slack"; workflow.ts refers to it by that alias.
export default {
  app: "slack",
  description:
    "The user's own Slack connection. It searches the week's mentions, DMs and replies, and sends the brief to the user as a DM.",
};
