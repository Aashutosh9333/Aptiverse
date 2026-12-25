import { z } from "zod";
export const testCaseSchema = z.object({
  name: z.string().min(2), input: z.string(), expected: z.string().min(1, "Expected output is required"),
  visibility: z.enum(["Public", "Protected"]),
});
export const exerciseSchema = z.object({
  title: z.string().min(4, "Title needs at least 4 characters"),
  type: z.enum(["Coding", "Predict Output", "Multiple Choice", "Project Task", "Debugging"]),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  instructions: z.string().min(20, "Instructions need at least 20 characters"),
});
export type ExerciseInput = z.infer<typeof exerciseSchema>;
