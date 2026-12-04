export default {
  app: "schedule",
  event: "everyHour",
  // Every hour at half past, weekends included. WINDOW_MINUTES in config.ts covers this interval, and DIGEST_HOUR picks
  // which run also sends the list; change them together.
  params: { moh: "30", weekends: "yes" },
};
