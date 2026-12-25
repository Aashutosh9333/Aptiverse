import { z } from "zod";

// Publish-time client validation mirroring the server gate (handle +
// display name + headline). The server re-validates authoritatively.
export const portfolioDraftSchema = z.object({
  name: z.string().trim().min(1, "Full name is required before publishing."),
  headline: z.string().trim().min(1, "Professional headline is required before publishing."),
  summary: z.string().max(300, "Professional summary must be 300 characters or fewer."),
  username: z.string().regex(/^[a-z][a-z0-9-]{1,28}[a-z0-9]$/, "Portfolio handle must be 3-30 lowercase letters, numbers or hyphens."),
});
export type PortfolioDraftInput = z.infer<typeof portfolioDraftSchema>;
