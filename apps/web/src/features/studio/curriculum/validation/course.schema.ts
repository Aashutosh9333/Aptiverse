import { z } from "zod";
export const courseSchema = z.object({
  title: z.string().min(4, "Title needs at least 4 characters"),
  category: z.string().min(2, "Category is required"),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  description: z.string().min(15, "Describe the course in at least 15 characters"),
});
export type CourseInput = z.infer<typeof courseSchema>;
