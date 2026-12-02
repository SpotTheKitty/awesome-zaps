<p align="center">
  <img src=".github/banner.png" alt="awesome-zaps: Paste one line. Your agent ships a Zap." width="100%">
</p>

<p align="center">
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/zapier/awesome-zaps" alt="License: MIT">
  </a>
  <a href="https://github.com/zapier/durable">
    <img src="https://img.shields.io/badge/built%20on-durable-ff4f00" alt="Built on durable">
  </a>
  <a href="https://zapier.sh">
    <img src="https://img.shields.io/badge/Browse%20Zaps-zapier.sh-ff4f00" alt="Browse Zaps at zapier.sh">
  </a>
</p>

# awesome-zaps

Ready-made Zaps you can install by pasting one line into your AI agent. Each one is plain, readable code that runs on Zapier, so the work keeps going after you close the tab.

> **For agents:** awesome-zaps is a library of Zap templates. A Zap runs on Zapier on a schedule (cron), a webhook, or an app event, with no server to host. Each template folder holds a `SKILL.md` with the build steps and a `workflow.ts` that is a `defineDurable` workflow. Zapier handles the login for each app it connects, so you never paste an API key for those apps. Install: add Zapier MCP at [mcp.zapier.com](https://mcp.zapier.com), or `npm install @zapier/zapier-sdk`.

## Why awesome-zaps

- **You want a task automated, not a project.** Pick a Zap, answer a few questions, and it is running. You don't design a workflow from a blank page.
- **You want your apps connected without handling credentials.** Zapier's managed auth handles the login for each connected app. You connect an account once and never paste an API key for it. A Zap that calls a service Zapier has no connection for says in its `SKILL.md` what it needs.
- **You want it to keep running in the background.** A Zap starts on a schedule, a webhook, or when something happens in one of your apps. It runs on Zapier, so there is no server, cron host or laptop to keep awake.
- **You want to see what it does before you trust it.** Every Zap is a folder of plain files. Read it, change it, or fork it.

## Install a Zap

Pick a folder in [`zaps/`](zaps), or browse them at [zapier.sh](https://zapier.sh). You need a Zapier account. Then use it with an agent or with code.

### With an agent

[Zapier MCP](https://mcp.zapier.com) lets your AI tool build and run Zaps for you.

1. Add Zapier MCP to your AI tool. [zapier.com/apps/ai-tools](https://zapier.com/apps/ai-tools) has the steps for Claude, ChatGPT, Cursor and more.
2. Paste this into your agent, with the folder name filled in:

   ```
   Build me this Zap, read how here: https://github.com/zapier/awesome-zaps/tree/main/zaps/<zap>
   ```

3. Answer the agent's questions. It asks for your values (a channel, a sheet, a job), then builds, tests and turns on the Zap in your Zapier account. If your agent isn't connected to Zapier MCP yet, it walks you through that first.

### With code

Every Zap is a [`defineDurable`](https://github.com/zapier/durable) workflow written against the [Zapier SDK](https://docs.zapier.com/sdk/reference.md), so you can read, change and build on one like any TypeScript project.

1. Clone this repo and open the Zap's folder. `workflow.ts` is the code, and `config.ts` holds the values to set.
2. Follow the [walkthrough](docs/WALKTHROUGH.md) to stand one up in your Zapier account with the SDK CLI, then tear it down again.
3. To write your own, install the SDK with `npm install @zapier/zapier-sdk`.

## Built on durable

Every Zap's `workflow.ts` is a [`defineDurable`](https://github.com/zapier/durable) workflow: plain async code whose steps are journaled, and that can wait or pause for a callback and resume after a restart. Zapier runs it for you, and the same code runs on your own compute. See the [durable README](https://github.com/zapier/durable#readme) for `ctx.step`, `ctx.wait` and `ctx.createCallback`.

## What's in a Zap

Each Zap is a folder of plain files. A Zap with nothing to configure or connect leaves out `config.ts` or `connections/`.

```
zaps/<zap>/
├── README.md        what it does and the one-line install prompt
├── SKILL.md         what the agent asks, builds and tests
├── workflow.ts      the Zap's code
├── config.ts        its settings; each "REPLACE_…" value is set per person
├── connections/     one file per account it uses
├── triggers/        what starts it; without one, the agent picks it with you
└── lib/             optional helpers workflow.ts imports
```

The rules for each file are in [AGENTS.md](AGENTS.md).

## Layout

| Path          | What lives here                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zaps/<zap>/` | One Zap per folder                                                                                                                                |
| `scripts/`    | The catalog test that checks every Zap folder                                                                                                     |
| `skills/`     | Skills for working on Zaps: [`create-zap-template`](skills/create-zap-template/SKILL.md) turns a zapier.com page or a running Zap into a template |
| `docs/`       | A [walkthrough](docs/WALKTHROUGH.md) for deploying and testing a Zap with the SDK CLI                                                             |

## Contributing

Zapier writes and maintains every Zap here, and the repo doesn't accept Zaps from outside contributors. [CONTRIBUTING.md](CONTRIBUTING.md) covers the quality bar and how a Zap is added, and [AGENTS.md](AGENTS.md) has the commands.

## Trademarks

Product and company names used in these Zaps are trademarks of their respective owners and are used only to identify the service each Zap integrates with. These Zaps are not affiliated with, endorsed by, or sponsored by those companies.

## License

The code and SKILL.md files in this repository are licensed under the MIT License (see [LICENSE](LICENSE)). The MIT License covers those files only. Using the Zapier service and APIs to run these zaps is governed separately by the [Zapier Terms of Service](https://zapier.com/legal/terms-of-service) or your other agreement with Zapier for use of the Zapier service, which apply regardless of the code license.
