import { z } from "zod";
export const acceptedAnswerSchema = z.object({
  discussionId: z.string().min(1), answerId: z.string().min(1),
  action: z.enum(["accept", "change", "remove"]),
});
export type AcceptedAnswerInput = z.infer<typeof acceptedAnswerSchema>;
