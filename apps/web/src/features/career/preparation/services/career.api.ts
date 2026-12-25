"use client";
// B15 Career API client (P39 frontend wiring).
// All endpoints live under /api/v1, session-cookie auth, errors
// { success:false, error, message } parsed by lib/api.ts into ApiError.
// Authenticated failures must surface — never fall back to sample data.
import { api, ApiError } from "@/lib/api";

const BASE = "/api/v1";
const seg = (v: string) => encodeURIComponent(v);
const get = <T>(path: string) => api<T>(path);
const send = <T>(method: string, path: string, body?: unknown) =>
  api<T>(path, { method, body: JSON.stringify(body ?? {}) });

// ---------- DTOs (contract shapes) ----------
export interface CareerRoleRequirement {
  skillName: string; level: string; importance: string; weight: number;
}
export interface CareerRole {
  id: string; slug: string; title: string; description: string;
  experienceLevel: string; responsibilities: string[]; tools: string[];
  interviewCategories: string[]; requirements: CareerRoleRequirement[];
}
export interface CareerProfile {
  stage?: string | null; experienceLevel?: string | null;
  targetIndustry?: string | null; domains: string[];
  employmentTypes: string[]; workModes: string[]; locations: string[];
  targetCompensation?: number | null; currency?: string | null;
  weeklyHours?: number | null; interests: string[];
}
export interface ReadinessComponent {
  key: string; label: string; weight: number; score: number;
  available: boolean; explanation: string;
}
export interface CareerOverview {
  profile: CareerProfile | null;
  activeGoal: {
    id: string; roleTitle: string; targetDate: string | null;
    status: string; planDays: number | null;
  } | null;
  readiness: {
    score: number; label: string; components: ReadinessComponent[];
    dataCoverage: number; methodologyVersion: string;
  } | null;
  skillCoverage: { satisfied: number; total: number; missing: string[] } | null;
  roadmapProgress: { done: number; total: number };
  resumeStatus: string | null;
  portfolioStatus: string | null;
  savedJobs: number;
  submittedApplications: number;
  milestones: { code: string; title: string; completedAt: string | null }[];
  upcomingTasks: {
    id: string; title: string; dueAt: string | null;
    priority: string; status: string;
  }[];
  counts: {
    resumes: number; coverLetters: number;
    tasksDone: number; tasksTotal: number;
  };
}
export interface CareerGoal {
  id: string; roleId: string; roleTitle: string;
  targetDate: string | null; priority: number; status: string;
  isPrimary: boolean; weeklyHours: number | null;
}
export type SkillClassification =
  | "SATISFIED" | "PARTIALLY_SUPPORTED" | "MISSING" | "INSUFFICIENT_EVIDENCE";
export interface SkillGapItem {
  skillName: string; category: string; requiredLevel: string;
  importance: string; classification: SkillClassification;
  provenance:
    | "SELF_REPORTED" | "LEARNING_BACKED" | "PROJECT_BACKED"
    | "VERIFIED_EVIDENCE" | null;
  evidence: string[]; nextAction: string;
}
export interface SkillGaps {
  goalId: string; roleTitle: string; items: SkillGapItem[];
  summary?: unknown;
}
export interface RoadmapItem {
  id: string; title: string; kind: string; phase: string;
  status: string; dueAt: string | null; estimateHours: number | null;
  resourceRef: string | null;
}
export interface CareerRoadmapDto {
  planId: string | null;
  phases: { key: string; title?: string; items: RoadmapItem[] }[];
}
export interface CareerTask {
  id: string; title: string; area: string; priority: string;
  dueAt: string | null; status: string; completionKind: string | null;
}
export interface ResumeEntry {
  id: string; heading: string; subheading: string; location: string;
  start: string; end: string; bullets: string[]; url: string;
}
export interface ResumeSection {
  key: string; title: string; visible: boolean; entries: ResumeEntry[];
}
export interface ResumeContent {
  personal: {
    name: string; title: string; email: string; phone: string;
    location: string; links: string[];
  };
  summary: string; skills: string[]; sections: ResumeSection[];
}
export interface ResumeDto {
  id: string; title: string; kind: string; templateSlug: string;
  status: string; revision: number; updatedAt: string;
  content: ResumeContent;
}
export interface ResumeVersion {
  id: string; label?: string; createdAt?: string; revision?: number;
  versionNumber?: number;
}
export interface ResumeAnalysis {
  id: string;
  findings: { severity: string; code: string; message: string }[];
  ats: { score: number; findings: unknown; keywordCoverage: unknown };
  methodologyVersion: string;
}
export interface ResumeTemplate {
  slug: string; name: string; description: string;
  columns: number; atsFriendly: boolean;
}
export interface CoverLetter {
  id: string; title: string; content?: string; status?: string;
  updatedAt?: string; [key: string]: unknown;
}
export interface JobRecommendation {
  jobId: string; title: string; company: string; location: string;
  workplaceType: string; employmentType: string; matchScore: number;
  matching: string[]; missing: string[]; explanation: string;
}
export interface CareerAnalytics {
  activity: { day: string; count: number }[];
  readinessHistory: { at: string; score: number }[];
  milestones: unknown;
  tasksByArea: unknown;
}
export interface AiStatus {
  available: boolean; label: string; capabilities: string[];
}

interface Items<T> { items: T[] }
interface Item<T> { item: T }

// ---------- endpoints ----------
export const careerApi = {
  roles: (q?: string) =>
    get<Items<CareerRole>>(
      `${BASE}/career/roles${q ? `?q=${encodeURIComponent(q)}` : ""}`,
    ),
  overview: () => get<Item<CareerOverview>>(`${BASE}/users/me/career/overview`),
  profile: () => get<Item<CareerProfile>>(`${BASE}/users/me/career/profile`),
  patchProfile: (body: Partial<CareerProfile>) =>
    send<Item<CareerProfile>>("PATCH", `${BASE}/users/me/career/profile`, body),

  goals: () => get<Items<CareerGoal>>(`${BASE}/users/me/career/goals`),
  createGoal: (body: {
    roleId: string; targetDate?: string; priority?: number;
    weeklyHours?: number; isPrimary?: boolean;
  }) => send<Item<CareerGoal>>("POST", `${BASE}/users/me/career/goals`, body),
  patchGoal: (id: string, body: Partial<CareerGoal>) =>
    send<Item<CareerGoal>>("PATCH", `${BASE}/career/goals/${seg(id)}`, body),
  deleteGoal: (id: string) =>
    send<void>("DELETE", `${BASE}/career/goals/${seg(id)}`),
  activateGoal: (id: string) =>
    send<Item<CareerGoal>>("POST", `${BASE}/career/goals/${seg(id)}/activate`),
  completeGoal: (id: string) =>
    send<Item<CareerGoal>>("POST", `${BASE}/career/goals/${seg(id)}/complete`),
  skillGaps: (goalId: string) =>
    get<Item<SkillGaps>>(`${BASE}/career/goals/${seg(goalId)}/skill-gaps`),
  roadmap: (goalId: string) =>
    get<Item<CareerRoadmapDto | null>>(`${BASE}/career/goals/${seg(goalId)}/roadmap`),
  generateRoadmap: (goalId: string) =>
    send<Item<CareerRoadmapDto>>(
      "POST", `${BASE}/career/goals/${seg(goalId)}/roadmap/generate`,
    ),

  tasks: () => get<Items<CareerTask>>(`${BASE}/users/me/career/tasks`),
  createTask: (body: {
    title: string; area: string; priority?: string; dueAt?: string;
  }) => send<Item<CareerTask>>("POST", `${BASE}/users/me/career/tasks`, body),
  patchTask: (id: string, body: Partial<CareerTask>) =>
    send<Item<CareerTask>>("PATCH", `${BASE}/career/tasks/${seg(id)}`, body),
  deleteTask: (id: string) =>
    send<void>("DELETE", `${BASE}/career/tasks/${seg(id)}`),

  resumes: () => get<Items<ResumeDto>>(`${BASE}/users/me/resumes`),
  createResume: (body: {
    title: string; kind: string; templateSlug?: string;
    targetRoleId?: string;
  }) => send<Item<ResumeDto>>("POST", `${BASE}/resumes`, body),
  resume: (id: string) => get<Item<ResumeDto>>(`${BASE}/resumes/${seg(id)}`),
  patchResume: (
    id: string,
    body: {
      title?: string; templateSlug?: string;
      content?: ResumeContent; revision: number;
    },
  ) => send<Item<ResumeDto>>("PATCH", `${BASE}/resumes/${seg(id)}`, body),
  deleteResume: (id: string) =>
    send<void>("DELETE", `${BASE}/resumes/${seg(id)}`),
  duplicateResume: (id: string) =>
    send<Item<ResumeDto>>("POST", `${BASE}/resumes/${seg(id)}/duplicate`),
  archiveResume: (id: string) =>
    send<Item<ResumeDto>>("POST", `${BASE}/resumes/${seg(id)}/archive`),
  saveResumeVersion: (id: string) =>
    send<Item<ResumeVersion>>("POST", `${BASE}/resumes/${seg(id)}/versions`),
  resumeVersions: (id: string) =>
    get<Items<ResumeVersion>>(`${BASE}/resumes/${seg(id)}/versions`),
  restoreResumeVersion: (id: string, versionId: string) =>
    send<Item<ResumeDto>>(
      "POST",
      `${BASE}/resumes/${seg(id)}/versions/${seg(versionId)}/restore`,
    ),
  analyzeResume: (id: string, body: { jobId?: string; jobDescription?: string }) =>
    send<Item<ResumeAnalysis>>("POST", `${BASE}/resumes/${seg(id)}/analyze`, body),
  importResume: (id: string, sources: string[]) =>
    send<Item<ResumeDto>>("POST", `${BASE}/resumes/${seg(id)}/import`, { sources }),
  tailorResume: (id: string, body: { jobId?: string; jobDescription?: string }) =>
    send<Item<ResumeDto>>("POST", `${BASE}/resumes/${seg(id)}/tailor`, body),
  templates: () => get<Items<ResumeTemplate>>(`${BASE}/career/templates`),

  coverLetters: () => get<Items<CoverLetter>>(`${BASE}/users/me/cover-letters`),
  createCoverLetter: (body: Record<string, unknown>) =>
    send<Item<CoverLetter>>("POST", `${BASE}/cover-letters`, body),
  patchCoverLetter: (id: string, body: Record<string, unknown>) =>
    send<Item<CoverLetter>>("PATCH", `${BASE}/cover-letters/${seg(id)}`, body),
  deleteCoverLetter: (id: string) =>
    send<void>("DELETE", `${BASE}/cover-letters/${seg(id)}`),

  jobRecommendations: () =>
    get<Items<JobRecommendation>>(`${BASE}/users/me/career/job-recommendations`),
  analytics: () =>
    get<Item<CareerAnalytics>>(`${BASE}/users/me/career/analytics`),
  aiStatus: () => get<Item<AiStatus>>(`${BASE}/career/ai/status`),
};

/** Binary export (PDF/text/JSON): fetch as blob, never JSON. */
export async function downloadExport(
  path: string,
  body: Record<string, unknown>,
  fallbackName: string,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR", status: 0,
      message: "Could not reach the server. Check your connection and retry.",
    });
  }
  if (!res.ok) {
    const data: unknown = await res.json().catch(() => ({}));
    const b = (data ?? {}) as { error?: unknown; message?: unknown };
    throw new ApiError({
      code: typeof b.error === "string" ? b.error : `HTTP_${res.status}`,
      status: res.status,
      message: typeof b.message === "string" ? b.message : "Export failed.",
    });
  }
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="?([^";]+)"?/.exec(disposition);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = match?.[1] ?? fallbackName;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const exportResumeFile = (
  id: string, format: "pdf" | "text" | "json",
) =>
  downloadExport(
    `${BASE}/resumes/${seg(id)}/export`,
    { format, pageSize: "A4" },
    `resume.${format === "text" ? "txt" : format}`,
  );

export const exportCoverLetterFile = (id: string, format: string) =>
  downloadExport(
    `${BASE}/cover-letters/${seg(id)}/export`, { format }, "cover-letter.pdf",
  );
