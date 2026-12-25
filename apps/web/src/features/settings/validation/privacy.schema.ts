import { z } from "zod";
export const visibilitySchema = z.enum(["public", "members", "private"]);
export const privacySchema = z.object({
  profileVisibility: visibilitySchema, portfolioVisibility: visibilitySchema,
  evidenceDefault: visibilitySchema, emailVisible: z.boolean(),
  locationVisible: z.boolean(), activityVisible: z.boolean(),
});
