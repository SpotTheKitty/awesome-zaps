import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  AI_AUTHENTICATION_ID,
  AI_MODEL_ID,
  LINK_COLUMN,
  SHEET_NAME,
  SPREADSHEET_ID,
  STATUS_COLUMN,
  STATUS_INSTRUCTIONS,
  STATUSES,
} from "./config.ts";

const sdk = createZapierSdk();

const SHEETS = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values`;
const NO_CHANGE = "No change";

// The Slack message as the channel trigger delivers it.
const InputSchema = z
  .object({
    ts: z.string(),
    thread_ts: z.string().nullable().optional(),
    text: z.string().nullable().optional(),
  })
  .loose();

const BatchSchema = z
  .object({
    valueRanges: z
      .array(
        z.object({ values: z.array(z.array(z.string())).default([]) }).loose(),
      )
      .default([]),
  })
  .loose();

// A tab name in A1 notation is quoted, with any quote inside it doubled.
const tab = `'${SHEET_NAME.replace(/'/g, "''")}'`;

async function sheets(path: string, init?: RequestInit): Promise<unknown> {
  const response = await sdk.fetch(`${SHEETS}${path}`, {
    connection: "google-sheets",
    ...init,
  });
  if (!response.ok) {
    throw new Error(`Google Sheets returned ${response.status} for ${path}`);
  }
  return response.json();
}

// A thread link has the parent's timestamp as p<digits>, or as thread_ts= when it points at a reply.
function linksToThread(cell: string, threadTs: string): boolean {
  return (
    cell.includes(`p${threadTs.replace(".", "")}`) ||
    cell.includes(`thread_ts=${threadTs}`)
  );
}

const workflow = defineDurable(
  "update-a-tracker-sheet-from-slack-thread-replies-with-ai",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );

    // Only replies inside a thread can move a tracked piece of work.
    const threadTs = input.thread_ts;
    if (!threadTs || threadTs === input.ts) {
      return { skipped: true, reason: "not-a-thread-reply", ts: input.ts };
    }
    const reply = (input.text ?? "").trim();
    if (!reply) {
      return { skipped: true, reason: "no-text", ts: input.ts };
    }

    const row = await ctx.step("find-tracker-row", async () => {
      const ranges = [LINK_COLUMN, STATUS_COLUMN]
        .map(
          (column) =>
            `ranges=${encodeURIComponent(`${tab}!${column}:${column}`)}`,
        )
        .join("&");
      const { valueRanges } = BatchSchema.parse(
        await sheets(`:batchGet?${ranges}`),
      );
      const links = valueRanges[0]?.values ?? [];
      const statuses = valueRanges[1]?.values ?? [];
      const index = links.findIndex((cells) =>
        linksToThread(cells[0] ?? "", threadTs),
      );
      if (index === -1) return null;
      // Sheet rows start at 1, and index 0 is the first row of the column.
      return { number: index + 1, status: statuses[index]?.[0] ?? "" };
    });

    if (!row) {
      return { skipped: true, reason: "thread-not-in-tracker", threadTs };
    }

    const picked = await ctx.step("pick-status", async () => {
      const result = await sdk.runAction({
        appKey: "ai",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          model_id: AI_MODEL_ID,
          authentication_id: AI_AUTHENTICATION_ID,
          instructions: STATUS_INSTRUCTIONS,
          inputFields: {
            reply,
            current_status: row.status || "(blank)",
            statuses: STATUSES.join(", "),
          },
          includeWorkflowData: false,
          outputFields: [
            {
              name: "new_status",
              type: "category_single",
              options: [...STATUSES, NO_CHANGE],
              isRequired: true,
            },
          ],
        },
      });
      const output = result.data[0] as { new_status?: string } | undefined;
      return output?.new_status ?? NO_CHANGE;
    });

    if (!STATUSES.includes(picked) || picked === row.status) {
      return { row: row.number, status: row.status, changed: false };
    }

    await ctx.step("update-status", async () =>
      sheets(
        `/${encodeURIComponent(`${tab}!${STATUS_COLUMN}${row.number}`)}?valueInputOption=USER_ENTERED`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ values: [[picked]] }),
        },
      ),
    );

    return {
      row: row.number,
      from: row.status,
      status: picked,
      changed: true,
    };
  },
);

export default workflow;
