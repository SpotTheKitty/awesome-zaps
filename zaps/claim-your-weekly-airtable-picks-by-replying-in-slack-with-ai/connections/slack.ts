// The account this zap uses as "slack"; workflow.ts refers to it by that alias.
export default {
  app: "slack",
  description:
    "The user's Slack connection, the same one the weekly picks zap posts with. It reads the picks thread and replies in it.",
};
