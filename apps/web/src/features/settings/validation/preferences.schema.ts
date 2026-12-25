import { z } from "zod";
export const learningGoalSchema = z.object({
  dailyGoalMinutes: z.number().min(5, "At least 5 minutes").max(480, "At most 8 hours"),
  weeklyGoalHours: z.number().min(1).max(60),
});
export const quietHoursSchema = z.object({
  quietStart: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
  quietEnd: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM"),
}).refine((v) => v.quietStart !== v.quietEnd, { message: "Start and end must differ", path: ["quietEnd"] });
export const careerSchema = z.object({
  roles: z.string().max(120), locations: z.string().max(120),
});
