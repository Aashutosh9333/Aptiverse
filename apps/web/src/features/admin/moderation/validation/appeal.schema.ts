import { z } from "zod";
export const appealReviewSchema = z.object({
  outcome: z.enum(["Upheld", "Reversed"]),
  note: z.string().min(15, "Explain the appeal outcome"),
});
