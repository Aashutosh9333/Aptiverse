import { z } from "zod";
export const moduleSchema = z.object({
  title: z.string().min(4, "Title needs at least 4 characters"),
  course: z.string().min(2, "Course is required"),
  objectives: z.string().min(10, "Add at least one objective"),
});
export const topicSchema = z.object({ title: z.string().min(3, "Topic title is required") });
export type ModuleInput = z.infer<typeof moduleSchema>;
