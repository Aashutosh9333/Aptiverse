import { z } from "zod";
export const testCaseSchema=z.object({input:z.string(),expected:z.string(),visibility:z.enum(["public","protected"])});
export const exerciseSchema=z.object({title:z.string().min(3,"Exercise title is too short"),problem:z.string().min(10,"Describe the problem"),starterCode:z.string().min(1,"Starter code is required"),testCases:z.array(testCaseSchema).min(1,"Add at least one test case"),hints:z.array(z.string()),solution:z.string()});
export type ExerciseDraft=z.infer<typeof exerciseSchema>;
