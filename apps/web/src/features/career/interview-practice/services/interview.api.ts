"use client";
// P40 practice API client. All endpoints under /api/v1, session-cookie auth,
// errors { success:false, error, message } parsed by lib/api.ts into ApiError.
// Authenticated failures must surface — never fall back to sample data.
// Execution: when no isolated provider exists the API returns
// 503 EXECUTION_UNAVAILABLE; the UI shows that honestly and never fabricates
// run/submit results. Voice/AI status endpoints report unavailable (B17).
import { api } from "@/lib/api";

const BASE = "/api/v1";
const seg = (v: string) => encodeURIComponent(v);
const get = <T>(path: string) => api<T>(path);
const send = <T>(method: string, path: string, body?: unknown) =>
  api<T>(path, { method, body: JSON.stringify(body ?? {}) });

// ---------- DTOs (contract shapes; summary/invitation fields defensive) ----------
export interface PracticeTypeDto {
  category: string; deliveryModes: string[];
  /** Backend registry omits `available` (category is available) and reports aiAvailable. */
  available?: boolean; aiAvailable?: boolean; note?: string | null;
}
export interface PracticeTemplateDto {
  id: string; slug?: string; title: string; category: string; difficulty?: string | null;
  durationMinutes: number; questionCount: number; description?: string | null;
}
export interface PracticeQuestionDto {
  id: string; kind?: string; category: string; topic?: string | null;
  difficulty?: string | null; title: string; prompt: string;
  options?: unknown; // string[] or {id,label}[] — no answer keys are ever sent
}
export interface PracticeProblemDto {
  id: string; slug?: string; title: string; difficulty?: string | null; topic?: string | null;
  statement: string; inputSpec?: string | null; outputSpec?: string | null;
  constraints?: string | null; examples?: { input: string; output: string }[];
  starterCode?: Partial<Record<"javascript" | "typescript" | "python", string>> | null;
  languages?: string[];
}
export interface PracticeLanguageDto {
  id: string; name: string; monaco?: string; available: boolean; note?: string | null;
}
export interface ExecutionStatusDto {
  available: boolean; provider?: string | null; label?: string | null;
}
export interface ServiceStatusDto { available: boolean; label?: string | null }

export interface SessionAnswerDto {
  text?: string | null; selectedOptions?: unknown; code?: string | null;
  language?: string | null; marked?: boolean; revision?: number;
}
export interface SessionQuestionDto {
  id: string; position?: number; kind?: string; category?: string; topic?: string | null;
  difficulty?: string | null; title: string; prompt: string; options?: unknown;
  problemId?: string | null; answer?: SessionAnswerDto | null;
}
export interface EvaluationCriterionDto {
  key: string; label: string; weight: number; score: number | null;
  contribution: number | null; evaluator?: string;
}
export interface EvaluationDto {
  status: string; score?: number | null; coverage?: number | null;
  criteria?: EvaluationCriterionDto[];
  strengths?: string[]; improvements?: string[]; nextSteps?: string[];
  feedback?: { strengths?: string[]; improvements?: string[]; nextSteps?: string[] } | null;
}
export interface PracticeSessionDto {
  id: string; category: string; deliveryMode?: string; status: string;
  difficulty?: string | null; title?: string | null;
  startedAt?: string | null; deadlineAt?: string | null;
  remainingSeconds?: number | null; submittedAt?: string | null;
  durationMinutes?: number | null;
  questions?: SessionQuestionDto[]; evaluation?: EvaluationDto | null;
}
export interface PracticeSessionSummaryDto {
  id: string; category?: string; deliveryMode?: string; status: string;
  difficulty?: string | null; title?: string | null;
  startedAt?: string | null; deadlineAt?: string | null; submittedAt?: string | null;
  createdAt?: string | null; remainingSeconds?: number | null;
  durationMinutes?: number | null; questionCount?: number | null;
  answeredCount?: number | null;
  score?: number | null; evaluationScore?: number | null; averageScore?: number | null;
  evaluation?: { status?: string; score?: number | null } | null;
  _count?: { questions?: number; submissions?: number };
}
export interface ExecutionJobDto {
  id: string; status: string; outcome?: string | null;
  stdout?: string | null; stderr?: string | null; compileOutput?: string | null;
  runtimeMs?: number | null; memoryKb?: number | null;
  testsPassed?: number | null; testsTotal?: number | null;
  testGroups?: { name: string; passed: number; total: number }[];
}
export interface PracticeSubmissionDto {
  id: string; problemTitle: string; language: string; status: string;
  outcome?: string | null; testsPassed?: number | null; testsTotal?: number | null;
  createdAt: string;
}
export interface PracticeAnalyticsDto {
  started: number; completed: number; attempted: number; solved: number;
  submissions: number; averageScore?: number | null;
  byCategory?: { category: string; sessions: number; averageScore?: number | null }[];
  note?: string | null;
}
export interface PracticeRecommendationDto {
  kind: string; title: string; href?: string | null; explanation?: string | null;
}
export interface PracticeInvitationDto {
  id: string; sessionId?: string; inviteeEmail?: string; email?: string;
  role?: string; status?: string; createdAt?: string | null;
  inviterEmail?: string | null; inviterName?: string | null;
}

export interface CreateSessionBody {
  templateId?: string; category?: string; difficulty?: string;
  durationMinutes?: number; deliveryMode?: string;
}
export interface SaveAnswerBody {
  text?: string; selectedOptions?: string[]; code?: string; language?: string;
  marked?: boolean;
  /** Omit on first save (server revision starts at 1; 0 is invalid). */
  revision?: number;
}

export const practiceApi = {
  types: () => get<{ items: PracticeTypeDto[] }>(`${BASE}/practice/types`),
  templates: () => get<{ items: PracticeTemplateDto[] }>(`${BASE}/practice/templates`),
  questions: (params?: { category?: string; difficulty?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.difficulty) qs.set("difficulty", params.difficulty);
    if (params?.q) qs.set("q", params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return get<{ items: PracticeQuestionDto[] }>(`${BASE}/practice/questions${suffix}`);
  },
  problems: () => get<{ items: PracticeProblemDto[] }>(`${BASE}/practice/problems`),
  languages: () => get<{ items: PracticeLanguageDto[] }>(`${BASE}/practice/languages`),
  executionStatus: () =>
    get<{ item: ExecutionStatusDto }>(`${BASE}/practice/execution/status`),
  voiceStatus: () => get<{ item: ServiceStatusDto }>(`${BASE}/practice/voice/status`),
  aiStatus: () => get<{ item: ServiceStatusDto }>(`${BASE}/practice/ai/status`),

  createSession: (body: CreateSessionBody) =>
    send<{ item: PracticeSessionDto }>("POST", `${BASE}/practice/sessions`, body),
  mySessions: () =>
    get<{ items: PracticeSessionSummaryDto[] }>(`${BASE}/users/me/practice/sessions`),
  session: (id: string) =>
    get<{ item: PracticeSessionDto }>(`${BASE}/practice/sessions/${seg(id)}`),
  startSession: (id: string) =>
    send<{ item: PracticeSessionDto }>("POST", `${BASE}/practice/sessions/${seg(id)}/start`),
  pauseSession: (id: string) =>
    send<{ item: PracticeSessionDto }>("POST", `${BASE}/practice/sessions/${seg(id)}/pause`),
  resumeSession: (id: string) =>
    send<{ item: PracticeSessionDto }>("POST", `${BASE}/practice/sessions/${seg(id)}/resume`),
  submitSession: (id: string) =>
    send<{ item: PracticeSessionDto }>("POST", `${BASE}/practice/sessions/${seg(id)}/submit`),
  saveAnswer: (sessionId: string, questionId: string, body: SaveAnswerBody) =>
    send<{ item: { revision: number; savedAt: string } }>(
      "PUT",
      `${BASE}/practice/sessions/${seg(sessionId)}/questions/${seg(questionId)}/answer`,
      body,
    ),

  runCode: (sessionId: string, body: { problemId: string; language: string; sourceCode: string; stdin?: string }) =>
    send<{ item: { jobId: string; status: string } }>(
      "POST", `${BASE}/practice/sessions/${seg(sessionId)}/run`, body),
  submitCode: (sessionId: string, body: { problemId: string; language: string; sourceCode: string }) =>
    send<{ item: { jobId: string; status: string } }>(
      "POST", `${BASE}/practice/sessions/${seg(sessionId)}/submit-code`, body),
  executionJob: (id: string) =>
    get<{ item: ExecutionJobDto }>(`${BASE}/practice/execution-jobs/${seg(id)}`),

  mySubmissions: () =>
    get<{ items: PracticeSubmissionDto[] }>(`${BASE}/users/me/practice/submissions`),
  analytics: () =>
    get<{ item: PracticeAnalyticsDto }>(`${BASE}/users/me/practice/analytics`),
  recommendations: () =>
    get<{ items: PracticeRecommendationDto[] }>(`${BASE}/users/me/practice/recommendations`),

  peerFeedback: (sessionId: string, body: { strengths: string[]; improvements: string[]; note?: string }) =>
    send<{ item: unknown }>("POST", `${BASE}/practice/sessions/${seg(sessionId)}/feedback`, body),
  invite: (body: { sessionId: string; inviteeEmail: string; role: string }) =>
    send<{ item: PracticeInvitationDto }>("POST", `${BASE}/practice/invitations`, body),
  myInvitations: () =>
    get<{ items: PracticeInvitationDto[] }>(`${BASE}/users/me/practice/invitations`),
  acceptInvitation: (id: string) =>
    send<{ item: PracticeInvitationDto }>("POST", `${BASE}/practice/invitations/${seg(id)}/accept`),
  declineInvitation: (id: string) =>
    send<{ item: PracticeInvitationDto }>("POST", `${BASE}/practice/invitations/${seg(id)}/decline`),
};
