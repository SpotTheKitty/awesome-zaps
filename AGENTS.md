# AGENTS.md

Instructions for AI agents working on this repository.

This repo holds Zaps written as code. This file holds the rules for working here. Anything with an owner elsewhere is linked, not restated.

## Where to work

| Path                 | What lives here                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `zaps/<zap>/`        | One zap: `workflow.ts`, `config.ts`, `connections/`, `triggers/`, `lib/`, `SKILL.md`, `README.md` |
| `scripts/`           | The `zap:deploy` and `zap:status` scripts, and the zap catalog test                               |
| `skills/`            | Skills for working on zaps, such as `create-zap-template`                                         |
| `docs/TESTING.md`    | How to test a zap against Zapier                                                                  |
| `docs/DEPLOY.md`     | What to expect when deploying a zap                                                               |
| `eslint.config.js`   | ESLint rules                                                                                      |
| `.fallowrc.jsonc`    | Fallow entry points and settings                                                                  |
| `.github/workflows/` | CI                                                                                                |

## Commands

**Always run commands from the repo root.**

| Task                                            | Command                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Everything below, in CI's order (the done gate) | `pnpm check`                                                                                                 |
| Type-check                                      | `pnpm types`                                                                                                 |
| Lint, failing on any warning                    | `pnpm lint`                                                                                                  |
| Format, or check formatting                     | `pnpm fmt`, `pnpm fmt:check`                                                                                 |
| Tests                                           | `pnpm test`                                                                                                  |
| Dead code, duplication, health score of 100     | `pnpm fallow`                                                                                                |
| Preview a deploy, deploy, check status          | `pnpm zap:deploy <zap> --dry-run`, `pnpm zap:deploy <zap>`, `pnpm zap:status <zap>`                          |
| Test a zap in your own account                  | `npx zap-pack deploy <zap>`, `npx zap-pack run <zap>`, `npx zap-pack remove <zap> --force` (docs/TESTING.md) |

Everything else is in the root `package.json`. The repo root is a zap-pack project, so the zap-pack CLI works here as it does in any project `npx zap-pack init` makes.

## Before you start

### Zapier SDK docs

**Read the SDK reference, not the version you remember.** The SDK is new and your training data does not describe it accurately. Use [the SDK reference](https://docs.zapier.com/sdk/reference.md), and install the skill with `npx skills add zapier/sdk`. Never guess a method name, app key, or action key: look it up.

### Scope

- **Change only what the task asks for.** No opportunistic renames, reformatting, dependency bumps, or refactors riding along in the same change. Spotted something worth fixing? Name it in the PR description and leave it.
- **If the task turns into a refactor or a redesign, stop and ask** before continuing.
- **Do not add a dependency, create a directory, or introduce a new pattern without asking.** A new zap's own folder is part of adding that zap.

## Requirements

### General

- **Never bypass the pre-commit hook** with `--no-verify`. Skipping it only moves the failure to CI.
- **Never commit a token, a trigger URL, or `.env`.** Code refers to connections by alias, named in the zap's `SKILL.md`.
- **Never describe how test runs work outside [docs/TESTING.md](docs/TESTING.md), or how deploys work outside [docs/DEPLOY.md](docs/DEPLOY.md), apart from the SDK CLI sequence in [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md).** Each owns its topic; a second description will drift from it.
- **Never start a test run or deploy a workflow without asking the user first.** Tell them which account it will touch. A run executes real side effects.

### Workflows

- **A zap is its folder of plain files, with no zap-pack imports.** An agent builds it with Zapier MCP by following its `SKILL.md`, so every file must read correctly as committed. Types, lint and fallow skip zap folders, and `scripts/catalog.test.ts` checks them instead.
  - `workflow.ts` imports nothing but `@zapier/zapier-durable`, `@zapier/zapier-sdk`, `zod`, `./config.ts` and helpers in `./lib/`, and names each account by its alias as a string (`connection: "slack"`).
  - `lib/` is optional: pure helpers `workflow.ts` imports as `./lib/<name>.ts`, with no SDK calls and no side effects. They're published with `workflow.ts`, so the zap's `SKILL.md` lists them in its build steps.
  - Each alias is a file in `connections/` whose default export is `{ app, description }`. The description says what the account must be able to do.
  - `triggers/` holds what starts it, as a plain object: `app`, `event`, `connection` (the alias) and `params`.
  - Every file names apps by slug (`slack`, `google-sheets`), never by implementation key. The agent resolves a trigger's full app ID from the slug when it builds, as each `SKILL.md` says.
- **Parse the input with zod on the first line of the handler.** That schema is the contract for what the trigger delivers.
- **Wrap each side effect in its own `ctx.step`**, named with a fixed kebab-case verb-noun (`post-to-triage`), so the Zapier editor shows it as an app step. When a step runs once per record in a loop, end its name with the record's primary id so each one is journaled on its own; never use an array index as the suffix.
- **Use durable's other primitives where the source calls for them.** A delay is `ctx.wait`, a human approval is `ctx.createCallback`, and independent per-record work can run in parallel. Each is documented in the [durable README](https://github.com/zapier/durable#readme); look up the signature there rather than from memory.
- **Put IDs and settings in `config.ts`**, one export each, with a comment naming what each one refers to. Lists and maps stay as constants at the top of `workflow.ts`.
  - A value each person sets is `"REPLACE_<NAME>"`, listed first, with a same-line comment that starts with how to get it, then what it is: `// Ask the user which channel gets the posts, then look up its ID with their Slack connection.` Defaults come after, with the reason on the line above.
  - A value worked out from another one is also a `REPLACE_` value, with "Look up from `<NAME>`", so the two can't disagree.
  - A per-person trigger setting is a `"REPLACE_…"` value in the trigger file, with the same kind of comment. A value used in both the trigger and `config.ts` takes the same `REPLACE_` name in both files, so one answer fills both.
- **Pin exact dependency versions.** Zapier's sandbox rejects a dependency published less than 24 hours ago.

### New code

- **Everything you add has a caller in this change.** No exported helper nothing imports, no config constant nothing reads, no abstraction with one implementation. Fallow treats `scripts/zap.ts` as the entry point, so a file it does not reach is reported as dead code.
- **Delete what you replaced.** If your change supersedes an implementation, remove it in the same change. Never leave both.
- **Search before you write.** The helper probably exists in another zap or in the SDK.
- **No defensive branch for a state that cannot occur here.** An empty `catch`, a null check the types already rule out, or validation for a shape no trigger sends looks careful and hides the real failure.

### No suppressions

There are no baselines and no suppression files, so nothing is grandfathered in. A new finding is a bug in your change, not something to get past a commit.

- **Never add** `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, or `fallow-ignore` comments.
- **Never add a fallow baseline** or lower the `--min-score` gate.
- **Never loosen a rule** in `eslint.config.js`, `tsconfig.json`, or `.fallowrc.jsonc` to make a change pass. Changing a rule is its own PR with its own justification.

### Code comments

- **Comment the constraint or the reason**, never the mechanism. If the code says what it does, the comment says why it has to.
- **Never restate the code.** `// increment the counter` above `count++` is noise.
- **Never explain the framework.** Assume the reader knows TypeScript and the Zapier SDK.
- **Never explain the current task** or the change you just made. The comment outlives the session that wrote it.
- **No `TODO` comments** for work already tracked in an issue or PR. Track it there.
- **No ticket keys or links** in code comments. They rot and the reader cannot open them.

### Documentation

- **Every zap folder gets a `SKILL.md` and a `README.md`** next to `workflow.ts`. The zaps in `zaps/` are examples; look at a few before writing one.
  - `SKILL.md` is what an agent follows to build the zap, and must work when installed on its own (skills.sh installs it without the rest of the folder). It links to the zap's folder on GitHub, then has: What it does, Ask the user (a table of every `REPLACE_` value and where it lives), Build it (with Zapier MCP), Test it (with a sample input) and Notes.
  - `README.md` is for people browsing GitHub: what the zap does in one line, its apps, an Install section with the one-line prompt for an agent, then each file and what it holds.
- **One document owns a topic.** Before adding a file, find the one that already covers it and extend it. A second document on the same subject is a second thing to maintain, and the pair will drift.
- **Never restate another document.** Link to it. If you find yourself summarizing a file "for convenience," delete the summary and link instead.
- **Never copy a command into prose.** `pnpm` commands live in `package.json`, and a copy will drift. The exceptions are the [Commands](#commands) table above and the commands in [docs/TESTING.md](docs/TESTING.md), [docs/DEPLOY.md](docs/DEPLOY.md) and [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md), which own those topics.
- **Keep docs true to the final diff.** Before every push, re-read each README, doc comment, and status line that describes the code you touched, including text you wrote earlier in the same PR, and check it against the final diff. Describe only what the code does now. Apply the same check to the PR description.

### Testing

- **Use `vi.mock()` for mocking** in unit tests.
- **Test error paths, success paths, and validation logic.**
- **A test's name must describe exactly the inputs and assertions in its body**, no more and no less. Re-read the name whenever you change the body, its inputs, or any identifier the name mentions.
- **Mock setup must match the calls the code path really makes.** Trace the path, queue only the responses it consumes, and delete mocks nothing uses after a refactor.
- **Tests live in `scripts/`.** Vitest runs only that folder.

### Pull requests

**Description:** say why the change is worth merging and anything in it that would otherwise read as arbitrary. Keep each section to tight bullets. Do not restate what CI already runs, and do not attribute motivation to a named person. If a test run on Zapier is part of the verification, say which input you ran and what you saw, because CI cannot show that.

Before requesting review:

- **Check the CI run for the latest commit.** A green run on an earlier commit is not a green run.
- **Re-read the description against the final diff.**

## Verifying your work

### Definition of done

A change is done when **both** of these pass:

- `pnpm check` exits zero. That is types, lint, format, tests, and fallow at 100, the same jobs CI runs on every pull request.
- **The pre-commit hook succeeds on your commit.** It runs Prettier on staged files, then ESLint, the type check, and fallow.

Run them. **Never report work as complete on the basis of a command you did not run.** If you could not run something, say which and why rather than implying you did.

A test run on Zapier is not in the gate. It needs a human sign-in and executes real side effects.

### When a check fails

1. Fix it and re-run the check.
2. Second failure on the same thing: stop guessing. State a new hypothesis before the next attempt.
3. Third failure: stop, revert, and report the failing output in full.

**Never route around a failing check.** No `--no-verify`, no suppression comment, no baseline, no disabled rule, no deleted or weakened assertion.

Common causes:

- **Wrong `node` or `pnpm`:** compare `node -v` and `pnpm -v` with `.tool-versions`. If asdf's shims are not first on your `PATH`, other installs win.
- **Fallow below 100:** `pnpm exec fallow health` lists the findings. `pnpm exec fallow dead-code` and `pnpm exec fallow dupes` list the others.
- **ESLint says a file "was not found by the project service":** the file sits outside every package's `tsconfig.json`. Move it into a package that includes it, or ignore the directory if tooling generates it.

## Where everything else lives

| Document                                   | What it covers                                      |
| ------------------------------------------ | --------------------------------------------------- |
| [README.md](README.md)                     | What the repo is, layout, and getting started       |
| [CONTRIBUTING.md](CONTRIBUTING.md)         | The quality bar, who contributes, and adding a zap  |
| [docs/TESTING.md](docs/TESTING.md)         | Testing a zap against Zapier                        |
| [docs/DEPLOY.md](docs/DEPLOY.md)           | Deploy expectations                                 |
| [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md) | Standing up and tearing down a zap with the SDK CLI |
