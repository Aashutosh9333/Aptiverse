import { z } from "zod";
export const cohortSchema = z.object({
  name: z.string().trim().min(3, "Cohort name needs at least 3 characters"),
  departmentId: z.string().min(1, "Choose a department"),
  instructor: z.string().trim().min(2, "Choose an instructor"),
  program: z.string().trim().min(3, "Choose a learning program"),
  capacity: z.coerce.number().int().min(1).max(500),
});
export const departmentSchema = z.object({
  name: z.string().trim().min(3, "Department name is too short"),
  code: z.string().trim().min(2).max(8),
  head: z.string().trim().min(2, "Add a department head"),
});
export const assignSchema = z.object({
  item: z.string().trim().min(2, "Choose what to assign"),
  cohortId: z.string().min(1, "Choose a cohort"),
  dueDate: z.string().trim().min(4, "Add a due date"),
});
export const assessmentSchema = z.object({
  title: z.string().trim().min(4, "Assessment title is too short"),
  cohortId: z.string().min(1, "Choose a cohort"),
  questions: z.coerce.number().int().min(1).max(200),
  dueDate: z.string().trim().min(4, "Add a due date"),
});
export const announcementSchema = z.object({
  title: z.string().trim().min(4, "Title is too short"),
  body: z.string().trim().min(10, "Announcement needs a little more detail"),
  audience: z.string().min(1),
  status: z.enum(["Published", "Scheduled", "Draft"]),
});
export const eventSchema = z.object({
  title: z.string().trim().min(3, "Event title is too short"),
  date: z.string().trim().min(4, "Add a date"),
  kind: z.enum(["Deadline", "Assessment", "Review week", "Holiday", "Event"]),
});
export const settingsSchema = z.object({
  name: z.string().trim().min(3, "Institution name is too short"),
  city: z.string().trim().min(2, "Add a city"),
});
export const reportSchema = z.object({
  name: z.string().trim().min(3, "Report name is too short"),
  scope: z.string().min(1),
  format: z.enum(["CSV", "PDF summary"]),
});
