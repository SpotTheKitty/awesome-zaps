// What starts the zap: a new item in any of the feeds. The defaults are AI Tracker's new-model feeds for six AI labs,
// which match the default WATCH_FOR in config.ts. Ask the user what they want to watch and swap in those feeds (RSS
// or Atom, up to 10 URLs), and rewrite WATCH_FOR to match.
export default {
  app: "rss",
  event: "multi_feed",
  params: {
    urls: [
      "https://live.aitracker.bot/feeds/openai.xml",
      "https://live.aitracker.bot/feeds/anthropic.xml",
      "https://live.aitracker.bot/feeds/google.xml",
      "https://live.aitracker.bot/feeds/deepseek.xml",
      "https://live.aitracker.bot/feeds/kimi.xml",
      "https://live.aitracker.bot/feeds/zai.xml",
    ],
    trigger_style: "smart",
  },
};
