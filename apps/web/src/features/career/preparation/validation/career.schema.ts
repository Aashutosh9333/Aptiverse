import {z} from "zod";
export const goalSchema=z.object({role:z.string().min(3),planDays:z.coerce.number().int().min(30).max(365),dailyHours:z.coerce.number().min(0.5).max(12)});
export const taskSchema=z.object({title:z.string().min(4,"Task title is too short"),minutes:z.coerce.number().int().min(5).max(480),area:z.string().min(2)});
export const resumeSchema=z.object({name:z.string().min(2),title:z.string().min(3),email:z.string().email(),summary:z.string().min(40,"Summary should be at least 40 characters")});
export const answerSchema=z.object({answer:z.string().min(20,"Write a fuller answer (20+ characters)")});
export const reminderSchema=z.object({time:z.string().regex(/^\d{2}:\d{2}$/),days:z.string().min(1)});
