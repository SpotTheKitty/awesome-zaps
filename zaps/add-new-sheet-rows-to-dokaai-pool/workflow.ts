import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";

import {
  PROJECT_ID,
  POOL_ID,
  CUSTOMER_ID_COLUMN,
  EMAIL_COLUMN,
  PHONE_COLUMN,
  NAME_COLUMN,
} from "./config.ts";

const sdk = createZapierSdk();

const Cell = z.union([z.string(), z.number()]).nullable().optional();

const InputSchema = z
  .object({
    id: Cell,
    row: Cell,
    [CUSTOMER_ID_COLUMN]: Cell,
    [EMAIL_COLUMN]: Cell,
    [PHONE_COLUMN]: Cell,
    [NAME_COLUMN]: Cell,
  })
  .loose();

function text(cell: string | number | null | undefined): string | undefined {
  const value = String(cell ?? "").trim();
  return value || undefined;
}

const workflow = defineDurable(
  "add-new-sheet-rows-to-dokaai-pool",
  async (ctx, rawInput) => {
    const input = InputSchema.parse(
      typeof rawInput === "string" ? JSON.parse(rawInput) : rawInput,
    );
    const customerId = text(input[CUSTOMER_ID_COLUMN]);
    if (!customerId) {
      return {
        skipped: true,
        reason: "no-customer-id",
        row: input.id ?? input.row ?? null,
      };
    }

    const details = Object.fromEntries(
      Object.entries({
        emailId: text(input[EMAIL_COLUMN]),
        phoneNumber: text(input[PHONE_COLUMN]),
        name: text(input[NAME_COLUMN]),
      }).filter(([, value]) => value),
    );

    const added = await ctx.step("add-customer-to-pool", async () =>
      sdk.runAction({
        appKey: "dokaai",
        actionType: "write",
        actionKey: "add_customers_to_pool",
        connection: "dokaai",
        inputs: {
          projectId: PROJECT_ID,
          customerPoolId: POOL_ID,
          uniqueCustomerId: customerId,
          ...details,
        },
      }),
    );

    return { customerId, added: added.data?.[0] ?? null };
  },
);

export default workflow;
