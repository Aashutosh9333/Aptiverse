import { z } from "zod";
export const emailSchema = z.string().trim().email("Enter a valid email address");
export const inviteSchema = z.object({
  emails: z.string().trim().min(3, "Add at least one email"),
  role: z.string().min(1),
  departmentId: z.string().optional().default(""),
});
export function parseEmailList(raw: string): { valid: string[]; invalid: string[] } {
  const parts = raw.split(/[\s,;]+/).map((p) => p.trim()).filter(Boolean);
  const valid: string[] = []; const invalid: string[] = [];
  for (const p of parts) (emailSchema.safeParse(p).success ? valid : invalid).push(p);
  return { valid, invalid };
}
