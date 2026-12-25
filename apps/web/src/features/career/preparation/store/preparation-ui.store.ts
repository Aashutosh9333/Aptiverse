"use client";
import { create } from "zustand";
import {
  initialTasks, problems as seedProblems, questions as seedQuestions,
  resources as seedResources, suggestions as seedSuggestions, goal,
  skills as seedSkills, stages as seedStages, activity as seedActivity,
  kpis as seedKpis, checklist as seedChecklist, upcoming as seedUpcoming,
  modules as seedModules, roles as seedRoles,
} from "../data/career.mock";
import type {
  ActivityPoint, CareerMode, ChecklistItem, Kpi, ModuleItem, PrepTask,
  Problem, Question, Resource, RoadmapStage, RoleOption, Skill,
  Suggestion, TabId, UpcomingItem,
} from "../types/career.types";
import type {
  AiStatus, CareerAnalytics, CareerGoal, CareerOverview, CareerProfile,
  CareerRole, JobRecommendation, ResumeTemplate,
} from "../services/career.api";

/**
 * P39 store. Guests see the labelled demo seed; once signed in, mode flips
 * to "live", seed collections are cleared, and hooks/useCareer hydrates
 * these same fields from the B15 API (no mock fallback when signed in).
 */
interface State {
  mode: CareerMode;
  tab: TabId; overlay: string | null; toast: string;
  role: string; planDays: number;
  tasks: PrepTask[]; problems: Problem[]; questions: Question[];
  resources: Resource[]; suggestions: Suggestion[];
  skills: Skill[]; stages: RoadmapStage[]; activity: ActivityPoint[];
  kpis: Kpi[]; checklist: ChecklistItem[]; upcoming: UpcomingItem[];
  modules: ModuleItem[]; roleOptions: RoleOption[];
  checklistDone: string[]; portfolioDone: string[]; designDone: string[];
  answers: Record<string, string>; intro: string;
  reminders: { time: string; days: string };
  viewState: "ready" | "loading" | "empty" | "error";
  // live-only server snapshots (null in demo mode)
  overview: CareerOverview | null;
  profile: CareerProfile | null;
  goals: CareerGoal[]; activeGoalId: string | null;
  roles: CareerRole[]; templates: ResumeTemplate[];
  analytics: CareerAnalytics | null;
  jobRecommendations: JobRecommendation[];
  aiStatus: AiStatus | null;
  readinessScore: number | null; readinessNote: string;
  goalSummary: string; goalStack: string[]; goalMeta: string;
  tasksDone: number; tasksTotal: number; dayOfPlan: number | null;
  set: (p: Partial<State>) => void;
  toggleTask: (id: string) => void;
  addTask: (t: PrepTask) => void;
  cycleProblem: (id: string) => void;
  toggleRevision: (id: string) => void;
  markAttempted: (id: string) => void;
  toggleSaved: (id: string) => void;
  applySuggestion: (id: string) => void;
  toggleIn: (key: "checklistDone" | "portfolioDone" | "designDone", v: string) => void;
  /** Signed in: drop every demo seed before live hydration. */
  enterLiveMode: () => void;
  /** Signed out: restore labelled demo seed, drop live snapshots. */
  exitLiveMode: () => void;
}

const demoSeed = {
  role: goal.role, planDays: 90, tasks: initialTasks,
  problems: seedProblems, questions: seedQuestions,
  resources: seedResources, suggestions: seedSuggestions,
  skills: seedSkills, stages: seedStages, activity: seedActivity,
  kpis: seedKpis, checklist: seedChecklist, upcoming: seedUpcoming,
  modules: [...seedModules] as ModuleItem[],
  roleOptions: seedRoles.map((title) => ({ id: title, title })),
  checklistDone: ["GitHub Profile & Pinned Repos"],
  portfolioDone: ["Project screenshots", "Live demo links", "Architecture notes"],
  designDone: ["Clarify requirements", "Estimate scale"],
  readinessScore: goal.checklist as number | null, readinessNote: goal.points,
  goalSummary: goal.summary, goalStack: goal.stack, goalMeta: goal.meta,
  tasksDone: goal.tasksDone, tasksTotal: goal.tasksTotal,
  dayOfPlan: goal.day as number | null,
};

export const usePrep = create<State>((set, get) => ({
  mode: "demo",
  tab: "overview", overlay: null, toast: "",
  ...demoSeed,
  answers: {},
  intro: "I am a full-stack developer focused on React, TypeScript, Node.js and PostgreSQL. I build documented, review-backed projects and I am preparing for a junior full-stack role.",
  reminders: { time: "07:00", days: "Mon–Sat" },
  viewState: "ready",
  overview: null, profile: null, goals: [], activeGoalId: null,
  roles: [], templates: [], analytics: null, jobRecommendations: [],
  aiStatus: null,
  set: (p) => set(p),
  toggleTask: (id) =>
    set({ tasks: get().tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }),
  addTask: (t) =>
    set({
      tasks: [...get().tasks, t],
      toast: get().mode === "live"
        ? "Task added to your plan."
        : "Task added to your plan (demo, local only).",
    }),
  cycleProblem: (id) =>
    set({
      problems: get().problems.map((p) =>
        p.id === id
          ? { ...p, status: p.status === "Todo" ? "Attempted" : p.status === "Attempted" ? "Solved" : "Todo" }
          : p),
    }),
  toggleRevision: (id) =>
    set({ problems: get().problems.map((p) => (p.id === id ? { ...p, revision: !p.revision } : p)) }),
  markAttempted: (id) =>
    set({ questions: get().questions.map((q) => (q.id === id ? { ...q, attempted: true } : q)) }),
  toggleSaved: (id) =>
    set({ resources: get().resources.map((r) => (r.id === id ? { ...r, saved: !r.saved } : r)) }),
  applySuggestion: (id) =>
    set({
      suggestions: get().suggestions.map((s) => (s.id === id ? { ...s, applied: true } : s)),
      toast: "Suggestion applied to your plan (simulation).",
    }),
  toggleIn: (key, v) => {
    const cur = get()[key];
    set({ [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } as Partial<State>);
  },
  enterLiveMode: () => {
    if (get().mode === "live") return;
    set({
      mode: "live", role: "", planDays: 0, tasks: [], skills: [],
      stages: [], activity: [], kpis: [], checklist: [], upcoming: [],
      modules: [], roleOptions: [], suggestions: [], checklistDone: [],
      readinessScore: null, readinessNote: "", goalSummary: "",
      goalStack: [], goalMeta: "", tasksDone: 0, tasksTotal: 0,
      dayOfPlan: null,
    });
  },
  exitLiveMode: () => {
    if (get().mode === "demo") return;
    set({
      mode: "demo", ...demoSeed, overview: null, profile: null,
      goals: [], activeGoalId: null, roles: [], templates: [],
      analytics: null, jobRecommendations: [], aiStatus: null,
    });
  },
}));
