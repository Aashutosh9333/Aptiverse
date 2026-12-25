import { z } from "zod";

export const roleSchema = z.object({
  name: z.string().trim().min(3, "Role name is required."),
  description: z.string().trim().min(10, "Describe what this role may do."),
});
export type RoleInput = z.infer<typeof roleSchema>;

export const roleAssignmentSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  roleId: z.enum(["SUPER_ADMIN", "PLATFORM_ADMIN", "MODERATOR", "SUPPORT_AGENT", "AUDITOR"]),
  scope: z.string().trim().min(3, "Scope is required (least privilege)."),
});
export type RoleAssignmentInput = z.infer<typeof roleAssignmentSchema>;
