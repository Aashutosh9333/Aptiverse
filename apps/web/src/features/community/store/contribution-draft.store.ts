"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
interface DraftState {
  drafts: Record<string, string>;
  setDraft: (key: string, value: string) => void;
  clearDraft: (key: string) => void;
}
export const useDraftStore = create<DraftState>()(persist((set) => ({
  drafts: {},
  setDraft: (key, value) => set((s) => ({ drafts: { ...s.drafts, [key]: value } })),
  clearDraft: (key) => set((s) => { const d = { ...s.drafts }; delete d[key]; return { drafts: d }; }),
}), { name: "aptiverse-contribution-drafts" }));
