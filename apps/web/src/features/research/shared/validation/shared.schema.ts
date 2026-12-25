import { z } from "zod";
export const readingProgressSchema = z.object({ progress: z.number().min(0).max(100) });
