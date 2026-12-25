import { z } from "zod";
export const editDiscussionSchema = z.object({
  title: z.string().trim().min(10, "Title needs at least 10 characters.").max(180),
  body: z.string().trim().min(30, "Body needs at least 30 characters."),
  tags: z.string().trim().min(1, "Add at least one tag."),
});
export type EditDiscussionInput = z.infer<typeof editDiscussionSchema>;
