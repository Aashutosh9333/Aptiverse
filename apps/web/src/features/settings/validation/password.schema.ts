import { z } from "zod";
export function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return { score, label: ["Too weak", "Weak", "Fair", "Good", "Strong", "Excellent"][score] };
}
export const changePasswordSchema = z.object({
  current: z.string().min(1, "Enter your current password"),
  next: z.string().min(8, "Use at least 8 characters"),
  confirm: z.string(),
}).refine((v) => v.next === v.confirm, { message: "Passwords do not match", path: ["confirm"] })
  .refine((v) => v.next !== v.current, { message: "New password must differ from the current one", path: ["next"] });
export const totpSchema = z.object({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code") });
export const reauthSchema = z.object({ password: z.string().min(8, "Enter your password to continue") });
