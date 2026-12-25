// DTO -> existing P40 UI shapes. Defensive about enum spellings the backend
// may use (BEGINNER vs EASY, IN_PROGRESS vs ACTIVE, ...). No values are
// invented: missing scores stay null, missing answer keys stay empty.
import type {
  ActiveSession, BankQuestion, Difficulty, FeedbackReport, InterviewConfig,
  InterviewTemplate, InterviewType, SessionRecord,
} from "../types/interview.types";
import type {
  PracticeQuestionDto, PracticeSessionDto, PracticeSessionSummaryDto,
  PracticeTemplateDto, SessionQuestionDto,
} from "./interview.api";
import { typeTitle } from "../utils/interview.utils";

export const categoryForType: Record<InterviewType, string> = {
  technical: "TECHNICAL", coding: "CODING", "system-design": "SYSTEM_DESIGN",
  behavioral: "BEHAVIORAL", project: "TECHNICAL", "full-mock": "MOCK",
  voice: "TECHNICAL", resume: "TECHNICAL", "job-specific": "TECHNICAL", peer: "TECHNICAL",
};
export function typeForCategory(category?: string | null): InterviewType {
  switch ((category ?? "").toUpperCase()) {
    case "CODING": case "DSA": return "coding";
    case "SYSTEM_DESIGN": return "system-design";
    case "BEHAVIORAL": case "HR": return "behavioral";
    case "MOCK": return "full-mock";
    default: return "technical"; // FRONTEND/BACKEND/DATABASE/TECHNICAL
  }
}
export const categoryLabel = (category?: string | null): string =>
  (category ?? "Technical").toLowerCase().replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export function difficultyToApi(d: Difficulty): string {
  // Backend enum: easy | medium | hard.
  return d === "Beginner" ? "easy" : d === "Advanced" ? "hard" : "medium";
}
export function difficultyFromApi(d?: string | null): Difficulty {
  switch ((d ?? "").toUpperCase()) {
    case "BEGINNER": case "EASY": case "JUNIOR": return "Beginner";
    case "ADVANCED": case "HARD": case "SENIOR": return "Advanced";
    default: return "Intermediate";
  }
}

/** Pick a deliveryMode the server says this category supports. */
export function deliveryModeFor(
  config: InterviewConfig,
  supported: string[] | undefined,
): string | undefined {
  const want = config.type === "peer" || config.mode === "Peer practice"
    ? ["PEER"]
    : config.mode === "AI-assisted"
      ? ["AI"]
      : ["SELF"];
  if (!supported || supported.length === 0) {
    return want[0] === "PEER" ? "PEER" : "SELF";
  }
  const match = supported.find((m) => want.some((w) => m.toUpperCase().includes(w)));
  // AI delivery is unavailable (B17): fall back to a self-paced mode the
  // server actually offers rather than sending an unsupported value.
  return match ?? supported.find((m) => m.toUpperCase().includes("SELF")) ?? supported[0];
}

export function optionLabels(options: unknown): string[] {
  if (!Array.isArray(options)) return [];
  return options.map((o) => {
    if (typeof o === "string") return o;
    if (o && typeof o === "object") {
      const rec = o as Record<string, unknown>;
      const label = rec.label ?? rec.text ?? rec.value ?? rec.id;
      return typeof label === "string" ? label : String(label ?? "");
    }
    return String(o ?? "");
  }).filter(Boolean);
}
export function selectedLabels(selected: unknown): string[] {
  return optionLabels(selected);
}

export function toBankQuestion(q: PracticeQuestionDto): BankQuestion {
  return {
    id: q.id, title: q.title, topic: q.topic || categoryLabel(q.category),
    type: typeForCategory(q.category), difficulty: difficultyFromApi(q.difficulty),
    prompt: q.prompt, modelPoints: [], followUp: "",
    options: optionLabels(q.options), kind: q.kind, category: q.category,
  };
}

export function toTemplate(t: PracticeTemplateDto): InterviewTemplate {
  const type = typeForCategory(t.category);
  return {
    id: t.id, category: t.category, type, title: t.title,
    topics: t.description || `${categoryLabel(t.category)} · ${t.questionCount} questions`,
    description: t.description ?? undefined, questionCount: t.questionCount,
    difficulty: difficultyFromApi(t.difficulty),
    duration: `${t.durationMinutes} min`, durationMin: t.durationMinutes,
    action: type === "coding" ? "Start Coding" : type === "system-design" ? "Start Designing" : "Start Practice",
  };
}

const ACTIVE = ["IN_PROGRESS", "ACTIVE", "STARTED", "RUNNING"];
const DONE = ["SUBMITTED", "COMPLETED", "EVALUATED", "FINISHED", "CLOSED", "EXPIRED", "EVALUATING", "EVALUATION_FAILED", "CANCELLED"];
export const isActiveStatus = (s?: string | null) => ACTIVE.includes((s ?? "").toUpperCase());
export const isPausedStatus = (s?: string | null) => (s ?? "").toUpperCase() === "PAUSED";
export const isDoneStatus = (s?: string | null) => DONE.includes((s ?? "").toUpperCase());
export const isResumableStatus = (s?: string | null) =>
  isActiveStatus(s) || isPausedStatus(s) ||
  ["CREATED", "DRAFT", "NOT_STARTED", "READY", "SCHEDULED"].includes((s ?? "").toUpperCase());

function uiStatus(s?: string | null): SessionRecord["status"] {
  if ((s ?? "").toUpperCase() === "EXPIRED") return "Expired";
  if ((s ?? "").toUpperCase() === "CANCELLED") return "Cancelled";
  if (isDoneStatus(s)) return "Completed";
  if (isPausedStatus(s)) return "Paused";
  if (isActiveStatus(s)) return "In Progress";
  return "Scheduled";
}
export function fmtDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—"
    : d.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
}
const roundOrNull = (n?: number | null) =>
  typeof n === "number" && Number.isFinite(n) ? Math.round(n) : null;

export function toSessionRecord(s: PracticeSessionSummaryDto): SessionRecord {
  const type = typeForCategory(s.category);
  const started = s.startedAt ?? s.createdAt ?? s.submittedAt;
  let durationMin = s.durationMinutes ?? 0;
  if (!durationMin && s.startedAt && s.deadlineAt) {
    durationMin = Math.max(0, Math.round(
      (new Date(s.deadlineAt).getTime() - new Date(s.startedAt).getTime()) / 60000));
  }
  return {
    id: s.id, type, category: s.category,
    title: s.title || `${categoryLabel(s.category)} Interview`,
    date: fmtDate(started), durationMin,
    rating: roundOrNull(s.score ?? s.evaluationScore ?? s.averageScore ?? s.evaluation?.score),
    status: uiStatus(s.status),
    questions: s.questionCount ?? s._count?.questions ?? 0, answered: s.answeredCount ?? undefined,
  };
}

function sessionQuestionToBank(q: SessionQuestionDto, category: string): BankQuestion {
  return {
    id: q.id, title: q.title, topic: q.topic || categoryLabel(q.category ?? category),
    type: typeForCategory(q.category ?? category),
    difficulty: difficultyFromApi(q.difficulty),
    prompt: q.prompt, modelPoints: [], followUp: "",
    options: optionLabels(q.options), kind: q.kind,
    category: q.category ?? category, problemId: q.problemId ?? null,
  };
}

/** Hydrate a server session into the existing ActiveSession UI shape. */
export function toActiveSession(
  dto: PracticeSessionDto,
  config: InterviewConfig,
): ActiveSession {
  const questions = [...(dto.questions ?? [])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((q) => sessionQuestionToBank(q, dto.category));
  const answers: Record<string, string> = {};
  const revisions: Record<string, number> = {};
  const selectedOptions: Record<string, string[]> = {};
  const marked: Record<string, boolean> = {};
  const codeAnswers: Record<string, { code: string; language: string }> = {};
  for (const q of dto.questions ?? []) {
    if (!q.answer) { revisions[q.id] = 0; continue; }
    answers[q.id] = q.answer.text ?? "";
    revisions[q.id] = q.answer.revision ?? 0;
    selectedOptions[q.id] = selectedLabels(q.answer.selectedOptions);
    marked[q.id] = Boolean(q.answer.marked);
    if (q.answer.code) {
      codeAnswers[q.id] = { code: q.answer.code, language: q.answer.language || "javascript" };
    }
  }
  const firstOpen = questions.findIndex((q) =>
    !(answers[q.id]?.trim()) && !(selectedOptions[q.id]?.length) && !codeAnswers[q.id]?.code);
  const durationMin = dto.durationMinutes ?? config.durationMin;
  const remaining = dto.remainingSeconds ?? null;
  return {
    id: dto.id, live: true, status: dto.status,
    config: { ...config, durationMin, difficulty: difficultyFromApi(dto.difficulty ?? config.difficulty) },
    title: dto.title || `${categoryLabel(dto.category)} Interview`,
    questions, answers, revisions, selectedOptions, marked, codeAnswers,
    index: firstOpen === -1 ? 0 : firstOpen,
    elapsedSec: remaining !== null ? Math.max(0, durationMin * 60 - remaining) : 0,
    paused: isPausedStatus(dto.status),
    round: 0,
    rounds: config.type === "full-mock" ? ["Technical", "Coding", "Behavioral"] : [typeTitle[config.type]],
    followUpsShown: {},
    deadlineAt: dto.deadlineAt ?? null, remainingSeconds: remaining,
    startedAt: dto.startedAt ?? null,
  };
}

/** Evaluation report from the API. No per-question scores / answer keys exist
 *  in the contract, so those stay null/empty instead of being fabricated. */
export function toFeedbackReport(dto: PracticeSessionDto): FeedbackReport {
  const ev = dto.evaluation ?? null;
  const questions = [...(dto.questions ?? [])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  let durationMin = dto.durationMinutes ?? 0;
  if (!durationMin && dto.startedAt && dto.deadlineAt) {
    durationMin = Math.max(0, Math.round(
      (new Date(dto.deadlineAt).getTime() - new Date(dto.startedAt).getTime()) / 60000));
  }
  const answered = questions.filter((q) =>
    q.answer?.text?.trim() || selectedLabels(q.answer?.selectedOptions).length || q.answer?.code?.trim()).length;
  return {
    sessionId: dto.id,
    title: dto.title || `${categoryLabel(dto.category)} Interview`,
    durationMin, questionCount: questions.length,
    criteria: (ev?.criteria ?? []).map((c) => ({
      name: c.label, score: c.score != null ? Math.round(c.score) : null,
      note: c.score != null
        ? `Weight ${c.weight} · contribution ${c.contribution != null ? Math.round(c.contribution * 10) / 10 : "—"}${c.evaluator ? ` · evaluator: ${c.evaluator}` : ""}`
        : `Weight ${c.weight} · ungraded — awaiting ${c.evaluator ?? "human"} evaluation (not scored as incorrect)`,
      weight: c.weight, contribution: c.contribution ?? undefined, evaluator: c.evaluator,
    })),
    strengths: ev?.strengths ?? ev?.feedback?.strengths ?? [],
    improvements: ev?.improvements ?? ev?.feedback?.improvements ?? [],
    nextSteps: ev?.nextSteps ?? ev?.feedback?.nextSteps ?? [],
    questionFeedback: questions.map((q) => {
      const text = q.answer?.text?.trim();
      const picked = selectedLabels(q.answer?.selectedOptions);
      const code = q.answer?.code?.trim();
      return {
        questionId: q.id, title: q.title,
        yourAnswer: text || (picked.length ? `Selected: ${picked.join(", ")}` : code ? code : "(no answer recorded)"),
        score: null,
        strengths: text || picked.length || code ? "Answer recorded for this question." : "No answer was recorded.",
        improve: "See the session-level strengths and improvement areas above.",
        modelPoints: [],
      };
    }),
    source: ev
      ? `Server evaluation (${ev.status}) · answered ${answered} of ${questions.length} questions`
      : "Evaluation pending — the server has not returned an evaluation for this session yet.",
    overallScore: roundOrNull(ev?.score),
    coverage: typeof ev?.coverage === "number" ? Math.round(ev.coverage <= 1 ? ev.coverage * 100 : ev.coverage) : null,
    evaluationStatus: ev?.status ?? "PENDING",
  };
}

/** Recommendations carry kind template/career; infer the workspace from title. */
export function recommendationType(kind: string, title: string): InterviewType {
  const t = `${kind} ${title}`.toLowerCase();
  if (t.includes("coding") || t.includes("dsa")) return "coding";
  if (t.includes("behavioral") || t.includes("star") || t.includes("hr")) return "behavioral";
  if (t.includes("system design")) return "system-design";
  if (t.includes("mock")) return "full-mock";
  return typeForCategory(kind);
}
