export type InterviewType = "technical" | "coding" | "system-design" | "behavioral" | "project" | "full-mock" | "voice" | "resume" | "job-specific" | "peer";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type InterviewMode = "Self-paced" | "AI-assisted" | "Peer practice";
export type FeedbackMode = "After each question" | "After interview";
export type WorkspaceKind = InterviewType | "feedback";
export type PracticeTab = "overview" | "mock" | "coding" | "system-design" | "behavioral" | "question-bank" | "sessions" | "analytics";

export interface InterviewConfig {
  type: InterviewType; role: string; difficulty: Difficulty; topics: string[];
  durationMin: number; mode: InterviewMode; feedbackMode: FeedbackMode; context: string;
  /** Live template id when starting from a server template card. */
  templateId?: string;
  /** Live category override (e.g. FRONTEND) when known. */
  category?: string;
}
export interface BankQuestion {
  id: string; title: string; topic: string; type: InterviewType; difficulty: Difficulty;
  prompt: string; modelPoints: string[]; followUp: string;
  /** Live only: MCQ options (labels), kind/category, linked coding problem. */
  options?: string[]; kind?: string; category?: string; problemId?: string | null;
}
export interface SessionRecord {
  id: string; title: string; type: InterviewType; date: string; durationMin: number;
  rating: number | null; status: "Completed" | "Paused" | "Scheduled" | "In Progress" | "Expired" | "Cancelled";
  questions: number; answered?: number; category?: string;
}
export interface ScheduledSession { id: string; title: string; date: string; time: string; durationMin: number; mode: string }
export interface CriterionRating {
  /** Null = ungraded criterion (awaiting its evaluator), never scored as 0. */
  name: string; score: number | null; note: string;
  /** Live evaluation detail. */
  weight?: number; contribution?: number; evaluator?: string;
}
export interface QuestionFeedbackItem {
  questionId: string; title: string; yourAnswer: string;
  /** Null in live mode — the API evaluation is session-level; no per-question score is invented. */
  score: number | null; strengths: string; improve: string; modelPoints: string[];
}
export interface FeedbackReport {
  sessionId: string; title: string; durationMin: number; questionCount: number;
  criteria: CriterionRating[]; strengths: string[]; improvements: string[]; nextSteps: string[];
  questionFeedback: QuestionFeedbackItem[]; source: string;
  /** Live evaluation headline values (null while evaluation is pending). */
  overallScore?: number | null; coverage?: number | null; evaluationStatus?: string;
}
export interface ActiveSession {
  id: string; config: InterviewConfig; title: string; questions: BankQuestion[];
  answers: Record<string, string>; index: number; elapsedSec: number; paused: boolean;
  round: number; rounds: string[]; followUpsShown: Record<string, boolean>;
  /** Live session fields (server is source of truth for timer/status). */
  live?: boolean; status?: string; deadlineAt?: string | null;
  remainingSeconds?: number | null; startedAt?: string | null;
  revisions?: Record<string, number>;
  selectedOptions?: Record<string, string[]>;
  marked?: Record<string, boolean>;
  codeAnswers?: Record<string, { code: string; language: string }>;
}
export interface InterviewTemplate {
  type: InterviewType; title: string; topics: string; duration: string; durationMin: number; action: string;
  /** Live template identity/detail. */
  id?: string; category?: string; description?: string; questionCount?: number; difficulty?: Difficulty;
}
