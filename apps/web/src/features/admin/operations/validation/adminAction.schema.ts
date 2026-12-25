import { z } from "zod";

export const adminActionSchema = z.object({
  reason: z.string().trim().min(10, "Give a reason of at least 10 characters — it is written to the audit log."),
});
export type AdminActionInput = z.infer<typeof adminActionSchema>;

export const inviteAdminSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  roleId: z.enum(["SUPER_ADMIN", "PLATFORM_ADMIN", "MODERATOR", "SUPPORT_AGENT", "AUDITOR"]),
  scope: z.string().trim().min(3, "Describe the access scope."),
});
export type InviteAdminInput = z.infer<typeof inviteAdminSchema>;

export const restrictionSchema = z.object({
  kind: z.enum(["Restricted", "Suspended"]),
  reason: z.string().trim().min(10, "Restriction reason is required (min 10 characters)."),
  durationDays: z.coerce.number().int().min(1).max(365),
});
export type RestrictionInput = z.infer<typeof restrictionSchema>;
