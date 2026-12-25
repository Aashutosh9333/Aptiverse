"use client";
import { create } from "zustand";
import type { ImportMethod, PaperDraft } from "../types/research.types";

export type ImportStep = "method" | "form" | "processing" | "review";
const emptyDraft: PaperDraft = { title: "", authors: "", year: new Date().getFullYear(), venue: "",
  field: "Computer Science", identifierLabel: "", identifierUrl: "", abstract: "", tags: "" };
interface ImportState {
  step: ImportStep; method: ImportMethod | null; draft: PaperDraft;
  progress: number; processingLabel: string; error: string | null; duplicateId: string | null;
  setMethod: (m: ImportMethod) => void; setStep: (s: ImportStep) => void;
  setDraft: (patch: Partial<PaperDraft>) => void; setProgress: (n: number, label: string) => void;
  setError: (e: string | null) => void; setDuplicateId: (id: string | null) => void; reset: () => void;
}
export const useImportStore = create<ImportState>((set) => ({
  step: "method", method: null, draft: emptyDraft, progress: 0,
  processingLabel: "", error: null, duplicateId: null,
  setMethod: (method) => set({ method, step: "form", error: null }),
  setStep: (step) => set({ step }),
  setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  setProgress: (progress, processingLabel) => set({ progress, processingLabel }),
  setError: (error) => set({ error }),
  setDuplicateId: (duplicateId) => set({ duplicateId }),
  reset: () => set({ step: "method", method: null, draft: emptyDraft, progress: 0, processingLabel: "", error: null, duplicateId: null }),
}));
