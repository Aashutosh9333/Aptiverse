import {z} from "zod";
export const inviteStudentSchema=z.object({email:z.string().email("Enter a valid email"),name:z.string().min(2,"Name required")});
export const assignmentSchema=z.object({title:z.string().min(4,"Title too short"),type:z.string().min(2),due:z.string().min(4,"Due date required"),points:z.coerce.number().min(1).max(500),instructions:z.string().min(10,"Add instructions")});
export const teamSchema=z.object({name:z.string().min(2),project:z.string().min(3),mentor:z.string().min(2)});
export const supportPlanSchema=z.object({goal:z.string().min(8,"Goal too short"),actions:z.string().min(8),mentor:z.string().min(2),reviewDate:z.string().min(4)});
export const announcementSchema=z.object({title:z.string().min(4),body:z.string().min(8),audience:z.string().min(2)});
export const gradeSchema=z.object({grade:z.coerce.number().min(0).max(100),feedback:z.string().min(3,"Feedback required")});
export const eventSchema=z.object({title:z.string().min(3),date:z.string().min(4),kind:z.string().min(2)});
export const settingsSchema=z.object({name:z.string().min(4),capacity:z.coerce.number().min(1).max(500)});
