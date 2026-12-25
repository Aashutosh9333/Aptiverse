"use client";
import { useDraftStore } from "../store/contribution-draft.store";
export function useContributionDraft(key: string) {
  const draft = useDraftStore((s) => s.drafts[key] ?? "");
  const setDraft = useDraftStore((s) => s.setDraft);
  const clearDraft = useDraftStore((s) => s.clearDraft);
  return { draft, save: (v: string) => setDraft(key, v), clear: () => clearDraft(key) };
}
