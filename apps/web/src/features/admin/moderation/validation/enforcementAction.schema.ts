import { z } from "zod";
export const temporaryRestrictionSchema = z.object({
  target: z.string().min(2, "Target is required"),
  scope: z.enum(["Job posting", "Messaging", "Applications", "Full account"]),
  durationDays: z.coerce.number().int().min(1).max(90),
  reason: z.string().min(10, "Explain the restriction"),
});
export const reversalSchema = z.object({
  reason: z.string().min(10, "Explain why enforcement is being reversed"),
});
