import { z } from "zod";
export const quizSchema=z.object({title:z.string().min(3),question:z.string().min(5,"Question is too short"),options:z.array(z.string().min(1)).min(2,"At least two options"),answer:z.number().int().min(0),explanation:z.string().min(5,"Explain the correct answer")}).refine(q=>q.answer<q.options.length,{message:"Correct option must exist",path:["answer"]});
export type QuizDraft=z.infer<typeof quizSchema>;
