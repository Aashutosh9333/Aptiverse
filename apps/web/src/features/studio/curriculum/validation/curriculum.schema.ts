import { z } from "zod";
export const importCurriculumSchema = z.object({
  title: z.string().min(4),
  category: z.string().min(2),
  courses: z.array(z.object({ title: z.string().min(2), modules: z.array(z.string()).optional() })).min(1, "At least one course is required"),
});
export const aiGenerationSchema = z.object({
  topic: z.string().min(4, "Topic needs at least 4 characters"),
  audience: z.enum(["Beginners", "Working developers", "Interview preparation"]),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  weeks: z.coerce.number().int().min(1).max(52),
});
export type ImportCurriculumInput = z.infer<typeof importCurriculumSchema>;
export type AiGenerationInput = z.infer<typeof aiGenerationSchema>;
