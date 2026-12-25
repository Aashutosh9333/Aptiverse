import { z } from "zod";
export const contributionBodySchema = z.string().trim().min(10, "Write at least 10 characters.").max(20000);
export const reportReasonSchema = z.enum(["spam", "harassment", "misinformation", "off-topic", "other"]);
export type ReportReason = z.infer<typeof reportReasonSchema>;
