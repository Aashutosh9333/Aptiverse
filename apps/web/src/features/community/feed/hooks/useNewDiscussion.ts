"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCreateThread } from "../../hooks/useCommunity";
import { slugifyTag } from "../../services/community.adapters";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { DiscussionType } from "../types/discussion.types";
import { discussionSchema } from "../validation/discussion.schema";

export interface NewDiscussionDraft {
  type: DiscussionType; title: string; body: string;
  categorySlug: string; tags: string[];
  code: string; codeLanguage: string; projectId: string;
  pollEnabled: boolean; pollQuestion: string; pollOptions: string[];
  pollSelectionMode: "single" | "multiple"; pollClosesAt: string;
}

export function useNewDiscussion() {
  const s = useFeedStore();
  const router = useRouter();
  const { create, isPending } = useCreateThread();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<NewDiscussionDraft>({
    type: s.newType, title: "", body: "", categorySlug: "", tags: [],
    code: "", codeLanguage: "typescript", projectId: "",
    pollEnabled: false, pollQuestion: "", pollOptions: ["", ""],
    pollSelectionMode: "single", pollClosesAt: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const validate = () => {
    const r = discussionSchema.safeParse({
      type: draft.type, title: draft.title, body: draft.body,
      categorySlug: draft.categorySlug, tags: draft.tags,
      code: draft.code || undefined, codeLanguage: draft.codeLanguage,
      projectId: draft.projectId || undefined,
      pollQuestion: draft.pollEnabled ? draft.pollQuestion : undefined,
      pollOptions: draft.pollEnabled ? draft.pollOptions : undefined,
    });
    if (r.success) { setErrors({}); return true; }
    const e: Record<string, string> = {};
    for (const issue of r.error.issues) e[String(issue.path[0])] = issue.message;
    setErrors(e); return false;
  };
  const submit = async (asDraft: boolean) => {
    if (!validate()) { setStep(1); return; }
    try {
      const thread = await create({
        type: draft.type, title: draft.title.trim(), body: draft.body.trim(),
        categorySlug: draft.categorySlug,
        tagSlugs: draft.tags.map(slugifyTag).filter(Boolean),
        codeSnippet: draft.code.trim()
          ? { language: draft.codeLanguage, code: draft.code.trim() } : null,
        projectId: draft.projectId.trim() || null,
        poll: draft.pollEnabled && draft.pollQuestion.trim() ? {
          question: draft.pollQuestion.trim(),
          options: draft.pollOptions.map((o) => o.trim()).filter(Boolean),
          selectionMode: draft.pollSelectionMode,
          closesAt: draft.pollClosesAt ? new Date(draft.pollClosesAt).toISOString() : null,
        } : null,
        draft: asDraft,
      });
      if (!thread) return; // guest: sign-in prompt already opened
      s.set({ drawer: null, tab: "latest" });
      s.notify(asDraft ? "Draft saved. Only you can see it until you publish." : "Discussion published.");
      router.push(`/community/${thread.slug || thread.id}`);
    } catch {
      // Error already surfaced by the mutation handler; keep the draft open.
    }
  };
  return {
    step, setStep, draft, setDraft, errors, validate,
    publish: () => void submit(false),
    saveDraft: () => void submit(true),
    isPending,
  };
}
