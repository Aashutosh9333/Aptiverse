"use client";
import { create } from "zustand";
import { initialResume } from "../data/career.mock";
import type { ResumeData } from "../types/career.types";
import type {
  ResumeAnalysis, ResumeContent, ResumeDto,
} from "../services/career.api";
import { resumeDtoToData } from "../services/career.adapters";

export interface ResumeVersionEntry {
  id: string | null; label: string; at: string;
  snapshot: ResumeData | null;
}
export type ResumeSaveState =
  | "demo" | "saved" | "unsaved" | "saving" | "error" | "none";

interface State {
  resume: ResumeData; section: string;
  versions: ResumeVersionEntry[];
  /** Live identity (null in demo / before a resume exists). */
  resumeId: string | null; docTitle: string; templateSlug: string;
  revision: number; status: string;
  rawContent: ResumeContent | null;
  dirty: boolean; saveState: ResumeSaveState;
  analysis: ResumeAnalysis | null;
  update: (p: Partial<ResumeData>) => void;
  setSection: (s: string) => void;
  saveVersion: () => void;
  restore: (i: number) => void;
  hydrateFromDto: (dto: ResumeDto, templateName: string) => void;
  clearLive: () => void;
  resetDemo: () => void;
  setSaveState: (s: ResumeSaveState) => void;
}

const blankResume: ResumeData = {
  name: "", title: "", email: "", location: "", summary: "", skills: "",
  experience: "", projects: "", education: "", certifications: "",
  links: "", template: "", targetJob: "",
};

export const useResumeStore = create<State>((set, get) => ({
  resume: initialResume, section: "personal",
  versions: [{
    id: null, label: "v1 — Initial draft", at: "Dec 20, 2026",
    snapshot: initialResume,
  }],
  resumeId: null, docTitle: "", templateSlug: "", revision: 0,
  status: "", rawContent: null, dirty: false, saveState: "demo",
  analysis: null,
  update: (p) =>
    set({
      resume: { ...get().resume, ...p },
      dirty: get().resumeId ? true : get().dirty,
      saveState: get().resumeId ? "unsaved" : get().saveState,
    }),
  setSection: (s) => set({ section: s }),
  saveVersion: () =>
    set({
      versions: [{
        id: null,
        label: `v${get().versions.length + 1} — Saved draft`,
        at: "Today (demo)", snapshot: get().resume,
      }, ...get().versions],
    }),
  restore: (i) => {
    const snap = get().versions[i]?.snapshot;
    if (snap) set({ resume: snap });
  },
  hydrateFromDto: (dto, templateName) =>
    set((s) => ({
      resume: {
        ...resumeDtoToData(dto, templateName),
        targetJob: s.resume.targetJob,
      },
      resumeId: dto.id, docTitle: dto.title,
      templateSlug: dto.templateSlug, revision: dto.revision,
      status: dto.status, rawContent: dto.content,
      dirty: false, saveState: "saved",
    })),
  clearLive: () =>
    set({
      resume: blankResume, versions: [], resumeId: null, docTitle: "",
      templateSlug: "", revision: 0, status: "", rawContent: null,
      dirty: false, saveState: "none", analysis: null,
    }),
  setSaveState: (saveState) => set({ saveState }),
  resetDemo: () =>
    set({
      resume: initialResume,
      versions: [{
        id: null, label: "v1 — Initial draft", at: "Dec 20, 2026",
        snapshot: initialResume,
      }],
      resumeId: null, docTitle: "", templateSlug: "", revision: 0,
      status: "", rawContent: null, dirty: false, saveState: "demo",
      analysis: null,
    }),
}));
