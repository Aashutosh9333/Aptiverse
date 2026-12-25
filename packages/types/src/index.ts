/**
 * @aptiverse/types — shared API/domain types.
 * Pure types plus the HttpStatus constant table; no runtime dependencies.
 * Safe to import from web, api, and other packages.
 */

/** Roles enforced server-side (Better Auth `role` additionalField, input:false). */
export type Role = "learner" | "reviewer" | "admin";

/** Submission lifecycle states used by the phase2 contribution workflow. */
export type SubmissionStatus =
  | "claimed"
  | "submitted"
  | "under-review"
  | "accepted"
  | "changes-requested"
  | "rejected";

export type ReviewDecision = "accepted" | "changes-requested" | "rejected";

export type EvidenceVisibility = "Private" | "Shared" | "Public";

/** ISO-8601 timestamp string as serialised over JSON. */
export type IsoDateString = string;

/**
 * Branded ID types: still plain strings at runtime, but the compiler stops
 * a NoteId being passed where a SubmissionId is expected. Cast once at the
 * trust boundary (route param / DB row), e.g. `id as SubmissionId`.
 */
export type Brand<T, B extends string> = T & { readonly __brand: B };
export type ID = string;
export type UserId = Brand<string, "UserId">;
export type NoteId = Brand<string, "NoteId">;
export type CollectionId = Brand<string, "CollectionId">;
export type ResourceId = Brand<string, "ResourceId">;
export type TaskId = Brand<string, "TaskId">;
export type SubmissionId = Brand<string, "SubmissionId">;
export type EvidenceId = Brand<string, "EvidenceId">;
export type NotificationId = Brand<string, "NotificationId">;

/** Authenticated user as exposed by GET /api/v1/users/me (Better Auth session user). */
export interface SessionUser {
  id: UserId;
  name: string;
  email: string;
  /** Null until a role is assigned; never trust a client-supplied role. */
  role: Role | null;
  image?: string | null;
  emailVerified?: boolean;
}

/**
 * Error body returned by the API. `error` is the stable machine-readable code
 * (e.g. "UNAUTHORIZED") that existing clients depend on; every other field is
 * additive and optional so this stays backward compatible.
 */
export interface ApiErrorBody {
  error: string;
  message?: string;
  requestId?: string;
  details?: unknown;
  [extra: string]: unknown;
}

/** Single-resource success envelope used by phase2 routes: `{ item }`. */
export interface ItemResponse<T> {
  item: T;
}

/** Collection success envelope used by phase2 routes: `{ items }`. */
export interface ListResponse<T> {
  items: T[];
}

/** Acknowledgement envelope used by phase2 routes: `{ ok: true }`. */
export interface OkResponse {
  ok: true;
}

/** Any success envelope the implemented API returns. */
export type ApiSuccess<T> = ItemResponse<T> | ListResponse<T> | OkResponse;

export interface PaginationParams {
  limit: number;
  offset: number;
}

export interface PaginationMeta extends PaginationParams {
  total: number;
  hasMore: boolean;
}

/** HTTP status codes used by the API, as a const table (not an enum). */
export const HttpStatus = {
  Ok: 200,
  Created: 201,
  NoContent: 204,
  BadRequest: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  Conflict: 409,
  UnprocessableEntity: 422,
  TooManyRequests: 429,
  InternalServerError: 500,
  ServiceUnavailable: 503,
} as const;

export type HttpStatusCode = (typeof HttpStatus)[keyof typeof HttpStatus];

/* ------------------------------------------------------------------ */
/* B01 Global Search & Learning Analytics                              */
/* ------------------------------------------------------------------ */

/** Discriminated search result types (real entities only). */
export type SearchResultType =
  | "learning_path"
  | "topic"
  | "resource"
  | "task"
  | "note"
  | "project"
  | "profile"
  | "job"
  | "help_article";

export interface SearchResultItem {
  type: SearchResultType;
  id: string;
  title: string;
  description: string;
  snippet: string;
  href: string;
  meta: string[];
  tech: string[];
  level: string | null;
  source: string;
  updatedAt: IsoDateString;
  score: number;
  saved: boolean;
  enrolled: boolean;
}

export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
  facets: { types: Record<SearchResultType, number> };
  meta: {
    total: number;
    page: number;
    limit: number;
    pageCount: number;
    hasMore: boolean;
  };
}

export type GoalMetric =
  | "lessons"
  | "activities"
  | "quizzes"
  | "contributions"
  | "learning_time";

export interface LearningGoalItem {
  id: string;
  title: string;
  description: string | null;
  metricType: GoalMetric;
  targetValue: number;
  periodStart: IsoDateString;
  targetDate: IsoDateString | null;
  status: "active" | "completed" | "archived";
  progress: {
    metricType: GoalMetric;
    current: number | null;
    target: number;
    pct: number | null;
    available: boolean;
    derivedStatus: "active" | "completed" | "archived" | "overdue";
    note?: string;
  };
}

/* ------------------------------------------------------------------ */
/* B02 Project Management & Workspace                                  */
/* ------------------------------------------------------------------ */

export type ProjectLevel = "beginner" | "intermediate" | "advanced";
export type ProjectMode = "guided" | "independent";
export type ProjectEnrollmentStatus = "active" | "paused" | "archived" | "completed";
export type ProjectTaskProgressStatus = "pending" | "in_progress" | "completed";
export type WorkspaceItemKind =
  | "note"
  | "test_case"
  | "deliverable"
  | "architecture_decision"
  | "custom_task";

export interface ProjectProgressSummary {
  completedRequiredTasks: number;
  totalRequiredTasks: number;
  completedTasks: number;
  totalTasks: number;
  /** Required-task %. Never implies verified evidence. */
  pct: number;
  completedMilestones: number;
  totalMilestones: number;
  currentMilestone: { id: string; position: number; title: string } | null;
}

export interface ProjectSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  level: ProjectLevel;
  mode: ProjectMode;
  status: string;
  visibility: string;
  isPersonal: boolean;
  featured: boolean;
  estimatedHoursMin: number | null;
  estimatedHoursMax: number | null;
  technologies: string[];
  skills: string[];
  prerequisiteSkills: string[];
  milestoneCount: number;
  taskCount: number;
  requiredTaskCount: number;
  saved: boolean;
  enrolled: boolean;
  enrollmentStatus: string | null;
  progress: ProjectProgressSummary | null;
  recommendation: { score: number; reasons: string[] } | null;
  publishedAt: IsoDateString | null;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface ProjectMilestoneView {
  id: string;
  position: number;
  title: string;
  description: string;
  estimatedHours: number | null;
  required: boolean;
  status: "completed" | "in_progress" | "pending";
  progress: { completedRequired: number; totalRequired: number; pct: number };
  tasks: {
    id: string;
    position: number;
    title: string;
    description: string;
    required: boolean;
    progressStatus: ProjectTaskProgressStatus;
    completedAt: IsoDateString | null;
  }[];
}

export interface ProjectReadiness {
  checks: { key: string; label: string; done: boolean; detail: string }[];
  passed: number;
  total: number;
  ready: boolean;
  missing: string[];
}

/* ------------------------------------------------------------------ */
/* B04 Portfolio & Public Profile                                     */
/* ------------------------------------------------------------------ */

export type ProfileVisibility = "public" | "unlisted" | "private";
export type PortfolioStatus = "draft" | "published" | "unpublished";

/**
 * The one 3-level skill-verification model (derived server-side, never
 * stored or user-settable):
 * 1 Self-reported, 2 Learning-backed, 3 Verified evidence.
 */
export type SkillVerificationLevel = 1 | 2 | 3;
export interface SkillVerification {
  level: SkillVerificationLevel;
  label: "Self-reported" | "Learning-backed" | "Verified evidence";
  evidenceCount: number;
  evidenceIds: string[];
  learningSignals: string[];
}

export interface PortfolioSkillItem {
  id: string;
  name: string;
  category: string;
  /** Self-claimed proficiency — a claim, separate from verification. */
  claimedLevel: "beginner" | "intermediate" | "advanced";
  visibility: "public" | "private";
  position: number;
  verification: SkillVerification;
}

export type ShowcaseStatus =
  | "self-reported"
  | "in-progress"
  | "completed-unverified"
  | "verified";
