# Stand up and tear down a Zap with the SDK CLI

This walks through one Zap from folder to running workflow and back to nothing, using only the [Zapier SDK CLI](https://docs.zapier.com/sdk/cli-reference.md). The example is [`post-matching-gmail-emails-to-slack`](../zaps/post-matching-gmail-emails-to-slack): a Gmail search starts it, and it posts each match to Slack. It uses two apps, so it covers connections, a trigger and an action.

Nothing here is specific to this repo's tooling. Each step is one CLI command, which is what a script would run for you later.

## Before you start

- A Zapier account, signed in: `npx zapier-sdk login`.
- A Gmail connection and a Slack connection in that account.
- The durable commands are beta. Opt in once per shell: `export ZAPIER_STABILITY=beta`. Without it the CLI answers `unknown command` for `validate-workflow` and the other workflow commands.

Pass `--json` to every command to get a JSON envelope. The IDs you need are in `data`. The examples below leave the flag off to stay short.

## 1. Find your connections

```bash
npx zapier-sdk list-connections gmail
npx zapier-sdk list-connections slack
```

Note the `id` of the Gmail and the Slack connection. The app argument filters by slug, and `--max-items` raises the page size if you have many connections. If you have more than one for an app, pick the account the Zap should use; nothing chooses for you. When you have no preference, `date` is the creation date, so it sorts newest first. Prefer a connection on the same app version as the trigger's `selected_api` from step 3.

## 2. Fill in the Zap's values

Copy the folder somewhere you can edit it, then set each `REPLACE_…` value. [`SKILL.md`](../zaps/post-matching-gmail-emails-to-slack/SKILL.md) lists them. This Zap has two:

- `SLACK_CHANNEL` in `config.ts`: a channel ID, starting with `C`. Look it up as described below, with the `channel_message` action.

- `query` in `triggers/search.ts`: the Gmail search that picks the emails. Use `in:inbox`.

This Zap posts to channels only. A DM needs the Slack `direct_message` action instead, as the Granola Zaps use. Its `channel` field takes a member ID, starting with `U`, which you look up the same way.

### Find the ID a field needs

A field that takes an ID gets it from your connection's choices. Never guess it from a name:

```bash
npx zapier-sdk list-action-input-field-choices <app> write <action> <field> --connection <connection id> --max-items 5000
```

- Each choice has a `key`, which is the ID to use, and a `label`. For Slack members the label is the username, not the email.
- The command returns 100 choices by default, so the one you want can be on a later page. Pass `--max-items` before you filter. A Slack workspace with a few thousand members needs it.
- There is no search option. Filter the JSON output with whatever tool you have. If more than one choice matches, ask the user which one.

## 3. Resolve the trigger

The trigger file names the app by slug. The workflow needs the app's key and version:

```bash
npx zapier-sdk list-triggers gmail
```

Find the entry whose `key` is the trigger's `event` (`search`) and join `app_key` and `app_version` as `<app_key>@<app_version>`. That is the trigger's `selected_api`.

## 4. Validate

Validation reads your account but changes nothing. Source files are keyed by absolute path here:

```bash
SRC=$(node -e 'const fs=require("fs");console.log(JSON.stringify({"/workflow.ts":fs.readFileSync("workflow.ts","utf8"),"/config.ts":fs.readFileSync("config.ts","utf8")}))')

npx zapier-sdk validate-workflow "$SRC" \
  --zapier-durable-version <version in package.json> \
  --dependencies '{"@zapier/zapier-sdk":"<version>","zod":"<version>"}' \
  --connections '{"gmail":{"connectionId":"<id>"},"slack":{"connectionId":"<id>"}}' \
  --trigger-configurations '{"workflow-trigger-0":{"selectedApi":"<selected_api>","action":"search","connection":"gmail","params":{"query":"<search>"}}}'
```

An empty `issues` list means the source, versions, bindings and trigger all check out. Use the versions pinned in the root `package.json`, exactly.

Read the raw output before you filter it. The CLI prints a beta banner ahead of the JSON, on stderr, so `2>&1` mixes it into the JSON and breaks any JSON parser. Drop stderr with `2>/dev/null` only once the command works, because that also hides an error message.

## 5. Create the workflow

```bash
npx zapier-sdk create-workflow post-matching-gmail-emails-to-slack --private
```

The name matches the folder and the `defineDurable` name, and it can't change once deployed. The workflow starts disabled with no code. Keep the `id` it returns. If you use a different name, put the same one in `defineDurable`.

## 6. Load a draft

A draft holds the code without making it live. Before you load it, check that the action fields in `workflow.ts` exist on your connection:

```bash
npx zapier-sdk list-action-input-fields slack write channel_message --connection <connection id>
```

Then create the draft:

```bash
npx zapier-sdk create-workflow-draft <workflow id>
```

Then load the source. Here the keys are plain filenames:

```bash
SRC=$(node -e 'const fs=require("fs");console.log(JSON.stringify({"workflow.ts":fs.readFileSync("workflow.ts","utf8"),"config.ts":fs.readFileSync("config.ts","utf8")}))')

npx zapier-sdk update-workflow-draft <workflow id> <draft id> "$SRC" \
  --zapier-durable-version <version> \
  --dependencies '{"@zapier/zapier-sdk":"<version>","zod":"<version>"}' \
  --connections '{"gmail":{"connectionId":"<id>"},"slack":{"connectionId":"<id>"}}' \
  --trigger '{"selected_api":"<selected_api>","action":"search","authentication_id":"<gmail connection id>","params":{"query":"<search>"}}'
```

The response carries `draft_revision`. You need it for the next step.

## 7. Test it

A draft run executes the code once without publishing, and it is free. Pass the sample from the Zap's `SKILL.md` as the input:

```bash
npx zapier-sdk run-workflow-draft <workflow id> <draft id> <draft_revision> --input '<sample json>'
```

This runs the real Slack action, so point the Zap at a channel you can spend a message on, never production data, and name anything it creates "[install-test] …". Read the result from the run list:

```bash
npx zapier-sdk list-workflow-runs <workflow id>
```

A run shows `started` for a few seconds, so poll the list until it becomes `finished`. `finished` means it worked, and the message is in Slack. `get-workflow-run` can show `started` for a run that has already failed, so trust the list. A finished draft run can show `output: null` even when the workflow returns an object.

## 8. Publish

```bash
npx zapier-sdk publish-workflow-draft <workflow id> <draft id> --disabled
npx zapier-sdk get-workflow <workflow id>
```

`--disabled` publishes the version without turning the trigger on. Publishing marks the draft `discarded`, so load a new draft to keep editing. The trigger shows as `unclaimed` while the workflow is disabled. Pass `--enabled` instead to go live.

Go live only from a clean, reviewed `main`, so the deployed source matches a commit. Publishing can succeed even when the trigger fails to attach, so after `--enabled`, run `get-workflow` and check that the workflow is enabled and the trigger is active with no error.

To roll back, check out the earlier commit and publish it again. Old versions stay in the workflow's history.

## 9. Tear it down

```bash
npx zapier-sdk delete-workflow <workflow id>
npx zapier-sdk list-workflows --max-items 5000
```

The workflow no longer appears in the list. `list-workflows` returns 100 by default with a `nextCursor`, so without `--max-items` a busy account can hide the answer. To keep it but stop it running, use `disable-workflow <workflow id>`.

## When something fails

| What you see                                     | Why                                                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `Could not find specified channel`               | `channel_message` needs a channel ID. A person's member ID needs `direct_message`.                    |
| `Invalid key in record` from `validate-workflow` | Its source keys must be absolute paths such as `/workflow.ts`. The draft and publish commands do not. |
| Run stays `started`                              | `get-workflow-run` lags. Check `list-workflow-runs`.                                                  |
| `publish-workflow-version` rejected with a 409   | The workflow has an open draft. Publish or discard it first, or pass `--ignore-open-drafts`.          |
| The ID you need isn't in the choices             | The command returns 100 choices by default. Pass `--max-items`, then filter.                          |
