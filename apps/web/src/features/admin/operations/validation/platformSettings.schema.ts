import { z } from "zod";

export const platformSettingsSchema = z.object({
  siteName: z.string().trim().min(2, "Site name is required."),
  supportEmail: z.string().trim().email("Enter a valid support email."),
  maxActiveClaims: z.coerce.number().int().min(1).max(20),
  reviewSlaHours: z.coerce.number().int().min(1).max(336),
  reportThreshold: z.coerce.number().int().min(1).max(100),
  sessionTimeoutHours: z.coerce.number().int().min(1).max(720),
  maintenanceMessage: z.string().trim().max(280),
});
export type PlatformSettingsInput = z.infer<typeof platformSettingsSchema>;
