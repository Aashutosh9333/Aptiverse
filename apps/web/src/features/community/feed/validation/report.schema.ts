import { z } from "zod";
export const reportSchema = z.object({
  category: z.enum(["spam", "harassment", "misleading", "copyright", "other"]),
  details: z.string().trim().min(10, "Please describe the concern (10+ characters)"),
});
export type ReportInput = z.infer<typeof reportSchema>;
