import { z } from "zod";

export const configSchema = z.object({
  type: z.enum(["technical", "coding", "system-design", "behavioral", "project", "full-mock", "voice", "resume", "job-specific", "peer"]),
  role: z.string().min(2, "Select a target role"),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  topics: z.array(z.string()).min(1, "Pick at least one topic").max(8, "Pick at most 8 topics"),
  durationMin: z.number().min(15).max(120),
  mode: z.enum(["Self-paced", "AI-assisted", "Peer practice"]),
  feedbackMode: z.enum(["After each question", "After interview"]),
  context: z.string().max(300),
});
export const scheduleSchema = z.object({
  title: z.string().min(3, "Title is too short"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z.string().min(3, "Pick a time"),
  durationMin: z.number().min(15).max(120),
  mode: z.string().min(2),
});
export const invitationSchema = z.object({
  email: z.string().email("Enter a valid email"),
  role: z.enum(["Interviewer", "Observer", "Candidate"]),
  message: z.string().max(500),
});
export const answerSchema = z.string().trim().min(10, "Write at least a short structured answer (10+ characters)");
export const peerFeedbackSchema = z.object({
  rating: z.number().min(1).max(5),
  strengths: z.string().trim().min(5, "Note at least one strength"),
  improvements: z.string().trim().min(5, "Note at least one improvement"),
});
export const privacySchema = z.object({
  recording: z.boolean(), transcript: z.boolean(), shareWithMentor: z.boolean(), retentionDays: z.number().min(0).max(365),
});
