import { z } from "zod";
export const evidenceSchema = z.object({
  title: z.string().min(3, "Title is required"),
  type: z.enum(["Platform Snapshot", "Document / PDF", "Image", "Communication Record", "System Log"]),
  source: z.string().min(2, "Source is required"),
  description: z.string().min(10, "Describe what this evidence shows"),
});
export const evidenceReviewSchema = z.object({
  finding: z.string().min(10, "Record what the evidence does or does not establish"),
  status: z.enum(["Reviewed", "Rejected"]),
});
