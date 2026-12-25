import { z } from "zod";
import { contributionBodySchema } from "../shared/validation/community.schema";
export const replySchema = z.object({ body: contributionBodySchema.max(5000) });
export type ReplyInput = z.infer<typeof replySchema>;
export const reportContributionSchema = z.object({
  reason: z.enum(["spam", "harassment", "misinformation", "off-topic", "other"]),
  details: z.string().trim().max(1000).optional(),
});
export type ReportContributionInput = z.infer<typeof reportContributionSchema>;
