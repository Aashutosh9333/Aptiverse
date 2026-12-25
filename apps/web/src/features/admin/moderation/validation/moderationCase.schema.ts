import { z } from "zod";
export const assignCaseSchema = z.object({
  assignee: z.string().min(2, "Select a moderator"),
  reason: z.string().min(5, "Give a short reason for the assignment change"),
});
export const escalateCaseSchema = z.object({
  team: z.string().min(2, "Select an escalation team"),
  reason: z.string().min(10, "Explain why this case needs escalation"),
});
export const infoRequestSchema = z.object({
  recipient: z.enum(["Organization", "Reporter (via protected relay)"]),
  subject: z.string().min(5, "Subject is too short"),
  body: z.string().min(20, "Explain what information is needed"),
  dueDate: z.string().min(1, "Choose a due date"),
});
export const resolveCaseSchema = z.object({
  resolution: z.string().min(10, "Summarize the resolution"),
  notifyParties: z.boolean(),
});
export const reopenCaseSchema = z.object({
  reason: z.string().min(10, "Explain why the case must be reopened"),
});
export const mergeCasesSchema = z.object({
  targetCaseId: z.string().min(3, "Select the case to merge into"),
  confirm: z.literal(true, { message: "Confirm the merge" }),
});
