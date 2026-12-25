import { z } from "zod";

export const featureFlagSchema = z.object({
  key: z.string().trim().regex(/^[a-z][a-z0-9_]*$/, "Key must be snake_case, starting with a letter."),
  name: z.string().trim().min(3, "Name is required."),
  description: z.string().trim().min(10, "Describe what this flag controls."),
  rollout: z.coerce.number().int().min(0).max(100),
  environment: z.enum(["Production", "Staging"]),
});
export type FeatureFlagInput = z.infer<typeof featureFlagSchema>;
