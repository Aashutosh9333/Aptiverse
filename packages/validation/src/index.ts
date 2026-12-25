/**
 * @aptiverse/validation — shared Zod schemas.
 *
 * Schemas mirror the implemented phase2 API contracts
 * (apps/api/src/modules/phase2/routes.ts) exactly, so the api can adopt them
 * without behaviour change and the web app can validate with the same rules.
 *
 * Zod is a peer dependency: web pins Zod 3, api pins Zod 4. Only API surface
 * stable across both majors is used here (object/string/number/boolean/
 * array/enum/optional/coerce/regex/length). Do not add Zod-4-only helpers
 * (z.email(), z.url(), .check(), error maps) until web upgrades.
 * Note: .email()/.url() string methods are deprecated in Zod 4 but still
 * supported; they are the cross-version spelling.
 */
import { z } from "zod";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@aptiverse/config";

/* ------------------------------------------------------------------ */
/* Generic query / param schemas                                       */
/* ------------------------------------------------------------------ */

/** Query-string pagination: `?limit=20&offset=0` (values coerced). */
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  offset: z.coerce.number().int().min(0).default(0),
});
export type PaginationInput = z.infer<typeof paginationSchema>;

/** Free-text search query: `?q=closures` (empty string when absent). */
export const searchQuerySchema = z.object({
  q: z.string().max(100).optional().default(""),
});
export type SearchQueryInput = z.infer<typeof searchQuerySchema>;

/** Generic `:id` route param. */
export const idParamSchema = z.object({
  id: z.string().min(1).max(128),
});
export type IdParamInput = z.infer<typeof idParamSchema>;

/** Generic `:slug` route param (no pattern: DB slugs are the source of truth). */
export const slugParamSchema = z.object({
  slug: z.string().min(1).max(128),
});
export type SlugParamInput = z.infer<typeof slugParamSchema>;

/* ------------------------------------------------------------------ */
/* Auth (mirrors Better Auth config: email/password, min length 8)     */
/* ------------------------------------------------------------------ */

export const emailSchema = z.string().trim().toLowerCase().email().max(254);

/** Better Auth defaults: minPasswordLength 8 (configured), max 128. */
export const passwordSchema = z.string().min(8).max(128);

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: passwordSchema,
});
export type SignUpInput = z.infer<typeof signUpSchema>;

/* ------------------------------------------------------------------ */
/* Notes (POST/PATCH /api/v1/notes)                                    */
/* ------------------------------------------------------------------ */

export const noteCreateSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.unknown().optional(),
  notebook: z.string().max(100).optional(),
  tags: z.array(z.string()).max(20).optional(),
});
export type NoteCreateInput = z.infer<typeof noteCreateSchema>;

/** PATCH body: every field optional except the optimistic-lock revision. */
export const noteUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.unknown().optional(),
  notebook: z.string().max(100).optional(),
  tags: z.array(z.string()).max(20).optional(),
  revision: z.number().int(),
});
export type NoteUpdateInput = z.infer<typeof noteUpdateSchema>;

/* ------------------------------------------------------------------ */
/* Collections & resource submissions                                  */
/* ------------------------------------------------------------------ */

export const collectionCreateSchema = z.object({
  title: z.string().min(3).max(120),
});
export type CollectionCreateInput = z.infer<typeof collectionCreateSchema>;

export const collectionAddResourceSchema = z.object({
  resourceId: z.string().min(1),
});
export type CollectionAddResourceInput = z.infer<typeof collectionAddResourceSchema>;

export const resourceSubmissionSchema = z.object({
  title: z.string().min(3).max(200),
  url: z.string().url(),
});
export type ResourceSubmissionInput = z.infer<typeof resourceSubmissionSchema>;

/* ------------------------------------------------------------------ */
/* Contribution workflow                                               */
/* ------------------------------------------------------------------ */

export const quizAnswerSchema = z.object({
  answer: z.string().min(1).max(200),
});
export type QuizAnswerInput = z.infer<typeof quizAnswerSchema>;

/** POST /api/v1/submissions/:id/revisions */
export const revisionCreateSchema = z.object({
  prUrl: z.string().regex(/^https:\/\/github\.com\/.+\/pull\/\d+/),
  summary: z.string().min(10).max(2000),
  artifacts: z.string().max(500).optional(),
  acSelf: z.number().int().min(0).max(10),
});
export type RevisionCreateInput = z.infer<typeof revisionCreateSchema>;

/** POST /api/v1/reviews/:submissionId/decision (exactly 10 criteria). */
export const decisionSchema = z.object({
  decision: z.enum(["accepted", "changes-requested", "rejected"]),
  criteria: z.array(z.boolean()).length(10),
  feedback: z.string().max(2000).optional(),
});
export type DecisionInput = z.infer<typeof decisionSchema>;

/** POST /api/v1/submissions/:id/feedback-responses */
export const feedbackResponseSchema = z.object({
  feedbackId: z.string().min(1),
  response: z.string().min(1).max(2000),
});
export type FeedbackResponseInput = z.infer<typeof feedbackResponseSchema>;

/** PATCH /api/v1/evidence/:id/visibility */
export const evidenceVisibilitySchema = z.object({
  visibility: z.enum(["Private", "Shared", "Public"]),
  inPortfolio: z.boolean().optional(),
});
export type EvidenceVisibilityInput = z.infer<typeof evidenceVisibilitySchema>;

/* ------------------------------------------------------------------ */
/* Parse helper (structural, so it accepts Zod 3 and Zod 4 schemas)    */
/* ------------------------------------------------------------------ */

export interface ParseIssue {
  /** Dot-joined field path, e.g. "criteria.3"; "" for the root value. */
  path: string;
  message: string;
}

export type ParseResult<T> = { ok: true; data: T } | { ok: false; issues: ParseIssue[] };

/** Minimal structural shape shared by Zod 3 and Zod 4 schemas. */
export interface SchemaLike<T> {
  safeParse(
    data: unknown,
  ):
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>;
        };
      };
}

/**
 * Validate without throwing and without leaking Zod-version-specific error
 * objects to callers. API layer maps `{ ok: false }` to its `{ error: CODE }`
 * body (422); forms map issues to fields.
 */
export function parseWith<T>(schema: SchemaLike<T>, data: unknown): ParseResult<T> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: issue.message,
    })),
  };
}

/* ------------------------------------------------------------------ */
/* B01 Search / Analytics / Goals (mirror apps/api B01 modules)        */
/* ------------------------------------------------------------------ */

export const searchTypeSchema = z.enum([
  "learning_path",
  "topic",
  "resource",
  "task",
  "note",
  "project",
]);

export const globalSearchQuerySchema = z.object({
  q: z.string().max(100).optional().default(""),
  type: searchTypeSchema.optional(),
  level: z.string().max(40).optional(),
  tech: z.string().max(40).optional(),
  source: z.string().max(60).optional(),
  date: z.enum(["week", "month", "year"]).optional(),
  sort: z.enum(["relevance", "title", "newest"]).optional().default("relevance"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});
export type GlobalSearchQueryInput = z.infer<typeof globalSearchQuerySchema>;

export const searchHistoryCreateSchema = z.object({
  query: z.string().trim().min(1).max(100),
  resultCount: z.number().int().min(0).max(1000000).optional(),
});
export type SearchHistoryCreateInput = z.infer<typeof searchHistoryCreateSchema>;

export const analyticsRangeSchema = z.object({
  days: z.coerce.number().int().min(1).max(366).optional().default(30),
  tz: z.string().max(64).optional().default("UTC"),
});
export type AnalyticsRangeInput = z.infer<typeof analyticsRangeSchema>;

export const goalMetricSchema = z.enum([
  "lessons",
  "activities",
  "quizzes",
  "contributions",
  "learning_time",
]);

export const goalCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(500).optional(),
  metricType: goalMetricSchema.optional().default("lessons"),
  targetValue: z.number().positive().max(100000),
  targetDate: z.string().optional().nullable(),
});
export type GoalCreateInput = z.infer<typeof goalCreateSchema>;

/* ------------------------------------------------------------------ */
/* B02 Projects / Workspace (mirror apps/api projects module)          */
/* ------------------------------------------------------------------ */

export const projectLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const projectModeSchema = z.enum(["guided", "independent"]);

export const projectCatalogueQuerySchema = z.object({
  q: z.string().max(100).optional().default(""),
  tab: z
    .enum(["all", "recommended", "guided", "independent", "mine", "saved", "completed"])
    .optional()
    .default("all"),
  category: z.string().max(60).optional(),
  level: projectLevelSchema.optional(),
  mode: projectModeSchema.optional(),
  tech: z.string().max(60).optional(),
  skill: z.string().max(80).optional(),
  sort: z.enum(["recommended", "title", "newest", "hours"]).optional().default("recommended"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
export type ProjectCatalogueQueryInput = z.infer<typeof projectCatalogueQuerySchema>;

export const personalProjectCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  level: projectLevelSchema.optional(),
  mode: projectModeSchema.optional(),
  technologies: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
});
export type PersonalProjectCreateInput = z.infer<typeof personalProjectCreateSchema>;

export const projectEnrollmentPatchSchema = z.object({
  status: z.enum(["active", "paused", "archived"]).optional(),
  repositoryUrl: z.string().max(2048).nullable().optional(),
  repositoryBranch: z.string().trim().min(1).max(120).nullable().optional(),
  deploymentUrl: z.string().max(2048).nullable().optional(),
  readmeUrl: z.string().max(2048).nullable().optional(),
  summary: z.string().max(2000).nullable().optional(),
});
export type ProjectEnrollmentPatchInput = z.infer<typeof projectEnrollmentPatchSchema>;

export const projectTaskProgressSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed"]),
});

export const workspaceItemCreateSchema = z.object({
  kind: z.enum(["note", "test_case", "deliverable", "architecture_decision", "custom_task"]),
  title: z.string().trim().min(3).max(240),
  body: z.string().max(5000).nullable().optional(),
  url: z.string().max(2048).nullable().optional(),
  status: z.enum(["open", "passed", "failed", "done"]).optional(),
});
export type WorkspaceItemCreateInput = z.infer<typeof workspaceItemCreateSchema>;

/** https://github.com/owner/repo(.git)? — mirrors the API rule. */
export const githubRepoUrlSchema = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.hostname !== "github.com") return false;
      if (url.username || url.password || url.search || url.hash) return false;
      const parts = url.pathname.split("/").filter(Boolean);
      return (
        parts.length === 2 &&
        /^[A-Za-z0-9_.-]+$/.test(parts[0]) &&
        /^[A-Za-z0-9_.-]+$/.test(parts[1].replace(/\.git$/, ""))
      );
    } catch {
      return false;
    }
  }, "Repository must be a https://github.com/owner/repo URL");

export const projectRevisionCreateSchema = z.object({
  repositoryUrl: githubRepoUrlSchema,
  deploymentUrl: z.string().max(2048).nullable().optional(),
  readmeUrl: z.string().max(2048).nullable().optional(),
  summary: z.string().trim().min(10).max(2000),
  artifacts: z.string().max(500).optional(),
  acSelf: z.number().int().min(0).max(10).optional(),
});
export type ProjectRevisionCreateInput = z.infer<typeof projectRevisionCreateSchema>;

/* ------------------------------------------------------------------ */
/* B04 Portfolio & Public Profile                                     */
/* ------------------------------------------------------------------ */

/** Normalized portfolio handle (server re-validates + reserved list). */
export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z][a-z0-9-]{1,28}[a-z0-9]$/,
    "Handle must be 3-30 lowercase letters, numbers or hyphens, starting with a letter",
  );
export type HandleInput = z.infer<typeof handleSchema>;

export const profileVisibilitySchema = z.enum([
  "public",
  "unlisted",
  "private",
]);

export const profileUpdateSchema = z.object({
  displayName: z.string().max(100).optional(),
  headline: z.string().max(160).optional(),
  summary: z.string().max(300).optional(),
  about: z.string().max(4000).optional(),
  location: z.string().max(120).optional(),
  availability: z
    .enum(["Open to Opportunities", "Open to Freelance", "Not Looking"])
    .optional(),
  visibility: profileVisibilitySchema.optional(),
  version: z.number().int().min(1).optional(),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
