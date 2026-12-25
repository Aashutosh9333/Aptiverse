import { z } from "zod";
export const accountDeletionSchema = z.object({
  confirmation: z.literal("DELETE", { message: "Type DELETE to confirm" }),
  reason: z.string().max(300).optional(),
  understood: z.literal(true, { message: "Confirm you understand the consequences" }),
});
