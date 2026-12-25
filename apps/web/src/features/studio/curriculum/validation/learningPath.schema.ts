import { z } from "zod";
export const learningPathSchema = z.object({
  title: z.string().min(4, "Title needs at least 4 characters"),
  category: z.string().min(2, "Category is required"),
  difficulty: z.enum(["Beginner", "Beginner to Advanced", "Intermediate", "Advanced"]),
  description: z.string().min(20, "Describe the path in at least 20 characters"),
  objectives: z.string().min(10, "Add at least one learning objective"),
});
export type LearningPathInput = z.infer<typeof learningPathSchema>;
