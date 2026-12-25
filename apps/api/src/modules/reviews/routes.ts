import { Router, type Request } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth, requireReviewer } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import { ValidationError } from "../../shared/errors.js";
import { legacyToOutcome } from "./core.js";
import {
  assignReview,
  cancelReviewRequest,
  claimReview,
  compareRevisions,
  decideReview,
  expireReviewRequest,
  getPreferences,
  getReviewDetail,
  getReviewHistory,
  getRubric,
  listReviews,
  listRubrics,
  myReviewActivity,
  patchDraft,
  postDraftFeedback,
  putCriterionResult,
  queueSummary,
  reassignReview,
  releaseAssignment,
  resolveFeedback,
  respondToFeedback,
  reviewerAnalytics,
  startAssignment,
  updatePreferences,
  type Actor,
  type QueueFilters,
} from "./service.js";

// B03 Review Queue & Unified Review Engine API (P17 queue, P11 workspace).
// Route order matters: literal segments (queue/assigned/completed/me/…)
// are registered before /reviews/:id. The legacy decision path
// POST /reviews/:submissionId/decision keeps working — :id may be a review
// request id, a review id, or a legacy submission id.

export const router = Router();

function actor(req: Request): Actor {
  return { id: req.user!.id, name: req.user!.name, role: req.user!.role };
}

function parse<T>(schema: z.ZodType<T>, data: unknown, code: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(code, "Invalid review parameters.", {
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  return result.data;
}

const boolParam = z
  .enum(["true", "false"])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === "true"));

const queueQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  domain: z.enum(["contribution", "project"]).optional(),
  type: z.enum(["contribution", "project"]).optional(),
  status: z
    .enum(["PENDING", "ASSIGNED", "IN_REVIEW", "DECIDED", "CANCELLED", "EXPIRED"])
    .optional(),
  assigned: z.enum(["me", "unassigned", "others", "all"]).optional(),
  resubmission: boolParam,
  overdue: boolParam,
  sort: z.enum(["oldest", "newest", "due", "title"]).optional().default("oldest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  offset: z.coerce.number().int().min(0).optional(),
});

function queueFilters(req: Request): QueueFilters {
  const q = parse(queueQuerySchema, req.query, "INVALID_REVIEW_QUERY");
  return {
    q: q.q || undefined,
    domain: q.domain ?? q.type,
    status: q.status,
    assigned: q.assigned === "all" ? undefined : q.assigned,
    resubmission: q.resubmission,
    overdue: q.overdue,
    sort: q.sort,
    page: q.offset !== undefined ? Math.floor(q.offset / q.limit) + 1 : q.page,
    limit: q.limit,
  };
}

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

// --- Queue (P17) ---
router.get("/api/v1/reviews/queue", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await listReviews(actor(req), "queue", queueFilters(req)));
}));
router.get("/api/v1/reviews/queue/summary", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await queueSummary(actor(req)));
}));
router.get("/api/v1/reviews/assigned", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await listReviews(actor(req), "assigned", queueFilters(req)));
}));
router.get("/api/v1/reviews/completed", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await listReviews(actor(req), "completed", queueFilters(req)));
}));
router.get("/api/v1/reviews/me/analytics", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await reviewerAnalytics(actor(req)));
}));
router.get("/api/v1/reviews/me/activity", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  const { page, limit } = parse(pageSchema, req.query, "INVALID_REVIEW_QUERY");
  res.json(await myReviewActivity(actor(req), page, limit));
}));
router.get("/api/v1/reviews/me/preferences", requireAuth, requireReviewer, asyncHandler(async (req, res) => {
  res.json(await getPreferences(actor(req)));
}));
const preferencesSchema = z.object({
  available: z.boolean().optional(),
  capacity: z.number().int().min(1).max(20).optional(),
  expertise: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});
router.patch("/api/v1/reviews/me/preferences", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await updatePreferences(actor(req), parse(preferencesSchema, req.body, "INVALID_PREFERENCES")));
}));
router.put("/api/v1/reviews/me/preferences", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await updatePreferences(actor(req), parse(preferencesSchema, req.body, "INVALID_PREFERENCES")));
}));

// --- Rubrics (read-only; authoring is a later admin phase) ---
router.get("/api/v1/review-rubrics", requireAuth, asyncHandler(async (req, res) => {
  const { domain } = parse(
    z.object({ domain: z.enum(["contribution", "project"]).optional() }),
    req.query,
    "INVALID_REVIEW_QUERY",
  );
  res.json(await listRubrics(domain));
}));
router.get("/api/v1/review-rubrics/:id", requireAuth, asyncHandler(async (req, res) => {
  res.json(await getRubric(String(req.params.id)));
}));

// --- Review requests ---
router.get("/api/v1/review-requests/:id", requireAuth, asyncHandler(async (req, res) => {
  res.json(await getReviewDetail(actor(req), String(req.params.id)));
}));
router.post("/api/v1/review-requests/:id/claim", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await claimReview(actor(req), String(req.params.id)));
}));
const assignSchema = z.object({
  reviewerId: z.string().min(1).max(100),
  reason: z.string().trim().max(500).optional(),
});
router.post("/api/v1/review-requests/:id/assign", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(assignSchema, req.body, "INVALID_ASSIGNMENT");
  res.json(await assignReview(actor(req), String(req.params.id), body.reviewerId, body.reason));
}));
const reasonSchema = z.object({
  reason: z.string().trim().min(5).max(500).optional(),
});
router.post("/api/v1/review-requests/:id/release", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reasonSchema, req.body ?? {}, "INVALID_RELEASE");
  res.json(await releaseAssignment(actor(req), String(req.params.id), body.reason));
}));
router.post("/api/v1/review-requests/:id/cancel", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reasonSchema, req.body ?? {}, "INVALID_CANCEL");
  res.json(await cancelReviewRequest(actor(req), String(req.params.id), body.reason));
}));
router.post("/api/v1/review-requests/:id/expire", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await expireReviewRequest(actor(req), String(req.params.id)));
}));
router.get("/api/v1/review-requests/:id/revisions", requireAuth, asyncHandler(async (req, res) => {
  const q = parse(
    z.object({
      from: z.coerce.number().int().min(1).optional(),
      to: z.coerce.number().int().min(1).optional(),
    }),
    req.query,
    "INVALID_REVIEW_QUERY",
  );
  res.json(await compareRevisions(actor(req), String(req.params.id), q.from, q.to));
}));

// --- Assignments ---
router.post("/api/v1/review-assignments/:id/start", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await startAssignment(actor(req), String(req.params.id)));
}));
router.post("/api/v1/review-assignments/:id/release", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reasonSchema, req.body ?? {}, "INVALID_RELEASE");
  res.json(await releaseAssignment(actor(req), String(req.params.id), body.reason));
}));
const reassignSchema = z.object({
  reviewerId: z.string().min(1).max(100),
  reason: z.string().trim().min(5).max(500).optional(),
});
router.post("/api/v1/review-assignments/:id/reassign", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reassignSchema, req.body, "INVALID_REASSIGNMENT");
  res.json(await reassignReview(actor(req), String(req.params.id), body.reviewerId, body.reason));
}));
// Reassignment/conflict requests from P17 dialogs: releasing with a recorded
// reason returns the work to the queue (no silent auto-reassignment).
router.post("/api/v1/reviews/:id/reassignment", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ reason: z.string().trim().min(5).max(500) }), req.body, "INVALID_REASSIGNMENT");
  res.json(await releaseAssignment(actor(req), String(req.params.id), body.reason));
}));
router.post("/api/v1/reviews/:id/conflict-of-interest", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ reason: z.string().trim().min(5).max(500) }), req.body, "INVALID_CONFLICT");
  res.json(await releaseAssignment(actor(req), String(req.params.id), body.reason, "CONFLICT"));
}));
router.post("/api/v1/reviews/:id/claim", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await claimReview(actor(req), String(req.params.id)));
}));
router.post("/api/v1/reviews/:id/release", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(reasonSchema, req.body ?? {}, "INVALID_RELEASE");
  res.json(await releaseAssignment(actor(req), String(req.params.id), body.reason));
}));

// --- P11 workspace: detail, draft, criteria, feedback, history, decision ---
router.get("/api/v1/reviews/:id", requireAuth, asyncHandler(async (req, res) => {
  res.json(await getReviewDetail(actor(req), String(req.params.id)));
}));
router.get("/api/v1/reviews/:id/history", requireAuth, asyncHandler(async (req, res) => {
  res.json(await getReviewHistory(actor(req), String(req.params.id)));
}));
const draftSchema = z.object({
  summary: z.string().max(4000).optional(),
  expectedVersion: z.number().int().min(1).optional(),
});
router.patch("/api/v1/reviews/:id/draft", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(await patchDraft(actor(req), String(req.params.id), parse(draftSchema, req.body, "INVALID_DRAFT")));
}));
const criterionSchema = z.object({
  score: z.number().min(0).max(100),
  feedback: z.string().max(2000).optional(),
  expectedVersion: z.number().int().min(1).optional(),
});
router.put("/api/v1/reviews/:id/criteria/:criterionId", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  res.json(
    await putCriterionResult(
      actor(req),
      String(req.params.id),
      String(req.params.criterionId),
      parse(criterionSchema, req.body, "INVALID_CRITERION"),
    ),
  );
}));
const feedbackSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  category: z.string().trim().min(1).max(60).optional(),
  criterionId: z.string().min(1).max(120).optional(),
});
router.post("/api/v1/reviews/:id/feedback", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const result = await postDraftFeedback(actor(req), String(req.params.id), parse(feedbackSchema, req.body, "INVALID_FEEDBACK"));
  res.status(201).json(result);
}));
const decisionSchema = z
  .object({
    decision: z.enum(["accepted", "changes-requested", "rejected"]).optional(),
    outcome: z.enum(["ACCEPTED", "CHANGES_REQUESTED", "REJECTED"]).optional(),
    criteria: z.array(z.boolean()).max(50).optional(),
    criteriaResults: z
      .array(
        z.object({
          criterionId: z.string().min(1).max(120),
          score: z.number().min(0).max(100),
          feedback: z.string().max(2000).optional(),
        }),
      )
      .max(50)
      .optional(),
    feedback: z.string().max(4000).optional(),
    summary: z.string().max(4000).optional(),
    reason: z.string().max(4000).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .refine((b) => b.decision !== undefined || b.outcome !== undefined, {
    message: "decision or outcome is required",
  });
router.post("/api/v1/reviews/:id/decision", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(decisionSchema, req.body, "INVALID_DECISION");
  res.json(
    await decideReview(actor(req), String(req.params.id), {
      outcome: body.outcome ?? legacyToOutcome(body.decision!),
      feedback: body.feedback ?? body.summary ?? body.reason,
      criteria: body.criteria,
      criteriaResults: body.criteriaResults,
      expectedVersion: body.expectedVersion,
    }),
  );
}));

// --- Feedback responses / resolution (P10/P16) ---
router.post("/api/v1/review-feedback/:id/response", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ response: z.string().trim().min(1).max(2000) }), req.body, "INVALID_RESPONSE");
  res.json(await respondToFeedback(actor(req), String(req.params.id), body.response));
}));
router.patch("/api/v1/review-feedback/:id/resolve", requireAuth, requireReviewer, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ resolved: z.boolean() }), req.body, "INVALID_RESOLVE");
  res.json(await resolveFeedback(actor(req), String(req.params.id), body.resolved));
}));
