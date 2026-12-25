import { z } from "zod";
export const discussionSchema = z.object({
  type: z.enum(["question", "discussion", "article", "showcase", "code-feedback", "resource"]),
  title: z.string().trim().min(10, "Title needs at least 10 characters").max(180, "Title is too long (180 max)"),
  body: z.string().trim().min(30, "Body needs at least 30 characters — give context so others can help"),
  categorySlug: z.string().min(1, "Choose a category"),
  tags: z.array(z.string()).min(1, "Add at least one tag").max(5, "Maximum 5 tags"),
  code: z.string().max(20000).optional(),
  codeLanguage: z.string().max(30).optional(),
  projectId: z.string().max(100).optional(),
  pollQuestion: z.string().max(200).optional(),
  pollOptions: z.array(z.string()).optional(),
}).superRefine((v, ctx) => {
  if (v.pollQuestion?.trim()) {
    const options = (v.pollOptions ?? []).map((o) => o.trim()).filter(Boolean);
    if (options.length < 2) {
      ctx.addIssue({ code: "custom", path: ["pollOptions"], message: "A poll needs at least two options" });
    }
  }
});
export type DiscussionInput = z.infer<typeof discussionSchema>;
