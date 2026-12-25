import { z } from "zod";
export const publishingSchema = z.object({
  version: z.string().regex(/^v\d+\.\d+$/, "Use a version like v1.4"),
  releaseNotes: z.string().min(15, "Release notes need at least 15 characters"),
  confirmHumanApproval: z.literal(true, { errorMap: () => ({ message: "Human approval confirmation is required" }) }),
});
export type PublishingInput = z.infer<typeof publishingSchema>;
