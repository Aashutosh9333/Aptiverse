import { z } from "zod";
export const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  username: z.string().regex(/^([a-z0-9_]{3,30})?$/, "3–30 lowercase letters, numbers or underscores"),
  headline: z.string().max(80, "Keep the headline under 80 characters"),
  location: z.string().max(80),
  timezone: z.string().min(1),
  bio: z.string().max(300, "Bio must be 300 characters or less"),
});
export const emailSchema = z.object({ email: z.string().email("Enter a valid email address") });
export const phoneSchema = z.object({
  phone: z.string().regex(/^\+?[0-9\s-]{10,15}$/, "Enter a valid phone number with country code"),
});
export const avatarSchema = z.object({
  type: z.enum(["image/jpeg", "image/png", "image/webp"], { message: "Use a JPG, PNG or WebP image" }),
  size: z.number().max(5 * 1024 * 1024, "Maximum file size is 5 MB"),
});
