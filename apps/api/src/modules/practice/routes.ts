// B16 Interview Practice / Coding Assessment routes (P40).
// Core practice is real; code execution is provider-gated and never
// runs in this process. Hidden tests/answer keys never serialize.
import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, UnavailableError,
  ValidationError,
} from "../../shared/errors.js";
import { auditStandalone } from "../audit/core.js";
import { recordCareerActivity } from "../career/service.js";
import {
  CATEGORIES, DELIVERY_MODES, LANGUAGES, TYPE_REGISTRY, rubricForCategory,
  scoreRubric,
} from "./core.js";
import { executionProvider } from "./provider.js";
import { evaluateSession, processExecutionJob } from "./service.js";

export const router = Router();
const auth = [requireAuth] as const;
const writeLimit = createRateLimiter({ name: "practice-write", windowMs: 15 * 60_000, max: 300 });
const execLimit = createRateLimiter({ name: "practice-exec", windowMs: 15 * 60_000, max: 60 });
const id = (req: { params: Record<string, string | string[] | undefined> }) =>
  String(req.params.id ?? "");
function requireFullAccount(req: { user?: { id: string; isAnonymous?: boolean | null } }) {
  if (!req.user) throw new ForbiddenError("AUTH_REQUIRED", "Sign in required.");
  if (req.user.isAnonymous) {
    throw new ForbiddenError("FULL_ACCOUNT_REQUIRED",
      "Create a full account to save practice sessions.");
  }
  return req.user.id;
}
const categoryEnum = z.enum(CATEGORIES);

async function notify(userId: string, type: string, text: string, dedupeKey: string) {
  try {
    const { notify: n } = await import("../admin/shared.js");
    await n(db, userId, type, text, "/practice/demo", dedupeKey);
  } catch { /* notifications best-effort */ }
}
async function requirePlatformAdmin(userId: string) {
  const me = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  const assignment = await db.platformRoleAssignment.findFirst({
    where: { userId, revokedAt: null,
      role: { key: { in: ["super_admin", "admin", "moderator"] } } },
  });
  if (me?.role !== "admin" && !assignment) {
    throw new ForbiddenError("ADMIN_REQUIRED", "Platform admin role required.");
  }
}

// ---------- registry / catalogue (public reads) ----------
router.get("/api/v1/practice/types", optionalAuth, asyncHandler(async (_req, res) => {
  res.json({ items: TYPE_REGISTRY, deliveryModes: DELIVERY_MODES });
}));
router.get("/api/v1/practice/templates", optionalAuth, asyncHandler(async (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const items = await db.practiceTemplate.findMany({
    where: {
      status: "published",
      ...(category ? { category: category.slice(0, 40) } : {}),
    },
    orderBy: { title: "asc" },
    take: 200,
  });
  res.json({ items });
}));
router.get("/api/v1/practice/questions", optionalAuth, asyncHandler(async (req, res) => {
  const raw = req.query as Record<string, string | undefined>;
  const category = raw.category?.slice(0, 40);
  const difficulty = raw.difficulty?.slice(0, 20);
  const q = raw.q?.slice(0, 200);
  const items = await db.practiceQuestion.findMany({
    where: {
      status: "published",
      ...(category ? { category } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } },
                     { prompt: { contains: q, mode: "insensitive" } },
                     { topic: { contains: q, mode: "insensitive" } }] } : {}),
    },
    orderBy: [{ category: "asc" }, { title: "asc" }],
    take: 200,
    select: { id: true, kind: true, category: true, topic: true,
      difficulty: true, title: true, prompt: true, options: true,
      skills: true, tags: true, timeMinutes: true, version: true },
  });
  res.json({ items, note: "Answer keys and model answers are server-only." });
}));
router.get("/api/v1/practice/problems", optionalAuth, asyncHandler(async (req, res) => {
  const { difficulty, topic } = req.query as Record<string, string | undefined>;
  const items = await db.codingProblem.findMany({
    where: { status: "published",
      ...(difficulty ? { difficulty: difficulty.slice(0, 20) } : {}),
      ...(topic ? { topic: topic.slice(0, 80) } : {}) },
    orderBy: [{ difficulty: "asc" }, { title: "asc" }],
    take: 200,
    select: { id: true, slug: true, title: true, difficulty: true,
      topic: true, statement: true, inputSpec: true, outputSpec: true,
      constraints: true, examples: true, starterCode: true,
      languages: true, skills: true, timeLimitMs: true,
      memoryLimitKb: true, version: true },
  });
  res.json({ items, note: "Hidden tests are never exposed; only aggregate results return." });
}));
router.get("/api/v1/practice/languages", optionalAuth, asyncHandler(async (_req, res) => {
  const provider = executionProvider();
  res.json({ items: LANGUAGES.map((l) => ({
    ...l, available: provider.available && l.priority === 1,
    note: provider.available
      ? "Available via the isolated execution provider."
      : "Runtime not configured; language listed for planning only.",
  })) });
}));
router.get("/api/v1/practice/execution/status", optionalAuth, asyncHandler(async (_req, res) => {
  const provider = executionProvider();
  res.json({ item: {
    available: provider.available, provider: provider.name,
    label: provider.label,
    note: "Untrusted code never runs in the API/web process. Example results in the UI are illustrative only.",
  } });
}));
router.get("/api/v1/practice/voice/status", optionalAuth, asyncHandler(async (_req, res) => {
  res.json({ item: { available: false,
    label: "Voice practice unavailable — no recording/transcription infrastructure. No transcripts are fabricated." } });
}));
router.get("/api/v1/practice/ai/status", optionalAuth, asyncHandler(async (_req, res) => {
  res.json({ item: { available: false,
    label: "AI interviewer unavailable (B17 skipped for now, next version). Simulations are labelled." } });
}));

// ---------- sessions ----------
const sessionInclude = {
  questions: { include: { answer: true }, orderBy: { position: "asc" as const } },
  evaluation: { include: { criteria: true } },
  participants: true,
};
function serializeSession(s: Record<string, unknown> & {
  questions: Record<string, unknown>[]; evaluation: Record<string, unknown> | null;
  deadlineAt: Date | null; status: string;
}) {
  const evaluation = s.evaluation as (Record<string, unknown> & {
    criteria: { criterionKey: string; label: string; weight: number; score: number | null; evaluator: string }[];
  }) | null;
  return {
    ...s,
    remainingSeconds: s.deadlineAt && s.status === "IN_PROGRESS"
      ? Math.max(0, Math.floor((new Date(s.deadlineAt).getTime() - Date.now()) / 1000))
      : null,
    questions: s.questions.map((q) => ({
      ...q,
      answer: q.answer ? {
        text: (q.answer as Record<string, unknown>).text,
        selectedOptions: (q.answer as Record<string, unknown>).selectedOptions,
        code: (q.answer as Record<string, unknown>).code,
        language: (q.answer as Record<string, unknown>).language,
        marked: (q.answer as Record<string, unknown>).marked,
        revision: (q.answer as Record<string, unknown>).revision,
      } : null,
    })),
    evaluation: evaluation ? {
      ...evaluation,
      criteria: evaluation.criteria.map((c) => ({
        key: c.criterionKey, label: c.label, weight: c.weight,
        score: c.score, evaluator: c.evaluator,
        contribution: c.score === null ? null : Math.round(c.score * c.weight) / 100,
      })),
    } : null,
  };
}
async function ownSession(userId: string, sessionId: string) {
  const s = await db.practiceSession.findFirst({
    where: { id: sessionId, userId }, include: sessionInclude,
  });
  if (!s) throw new NotFoundError("SESSION_NOT_FOUND", "Session not found.");
  return s;
}

router.post("/api/v1/practice/sessions", ...auth, writeLimit, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const body = z.object({
    templateId: z.string().max(80).optional(),
    category: categoryEnum.optional(),
    difficulty: z.enum(["easy", "medium", "hard"]).optional(),
    durationMinutes: z.number().int().min(5).max(240).optional(),
    deliveryMode: z.enum(DELIVERY_MODES).optional(),
    questionCount: z.number().int().min(1).max(30).optional(),
  }).parse(req.body ?? {});
  if (body.deliveryMode === "AI") {
    throw new UnavailableError("AI_UNAVAILABLE",
      "AI delivery is unavailable (B17 skipped for now). Choose self, timed, human, or peer.");
  }
  let template = null;
  if (body.templateId) {
    template = await db.practiceTemplate.findFirst({
      where: { id: body.templateId, status: "published" },
    });
    if (!template) throw new NotFoundError("TEMPLATE_NOT_FOUND", "Template not found.");
  }
  const category = body.category ?? template?.category ?? "TECHNICAL";
  const count = body.questionCount ?? template?.questionCount ?? 5;
  // Selection: published bank questions for the category (MOCK mixes),
  // coding categories get problems; versions snapshotted.
  const session = await db.$transaction(async (tx) => {
    const created = await tx.practiceSession.create({
      data: {
        userId, templateId: template?.id, templateVersion: template?.version,
        category, deliveryMode: body.deliveryMode ?? "SELF",
        difficulty: body.difficulty ?? template?.difficulty ?? "medium",
        durationMinutes: body.durationMinutes ?? template?.durationMinutes ?? 45,
        status: "READY",
      },
    });
    if (category === "CODING" || category === "DSA" || category === "MOCK") {
      const problems = await tx.codingProblem.findMany({
        where: { status: "published" }, orderBy: { title: "asc" },
        take: category === "MOCK" ? 2 : Math.min(count, 10),
      });
      let position = 0;
      for (const p of problems) {
        await tx.practiceSessionQuestion.create({
          data: { sessionId: created.id, problemId: p.id, position: position++,
            kind: "CODING", category, title: p.title, prompt: p.statement },
        });
      }
      if (category === "MOCK") {
        const qs = await tx.practiceQuestion.findMany({
          where: { status: "published", category: { in: ["TECHNICAL", "BEHAVIORAL", "SYSTEM_DESIGN"] } },
          orderBy: { title: "asc" }, take: Math.max(1, count - position),
        });
        for (const q of qs) {
          await tx.practiceSessionQuestion.create({
            data: { sessionId: created.id, questionId: q.id, position: position++,
              kind: q.kind, category: q.category, title: q.title,
              prompt: q.prompt, options: q.options as object },
          });
        }
      }
    } else {
      const qs = await tx.practiceQuestion.findMany({
        where: { status: "published", category },
        orderBy: { title: "asc" }, take: count,
      });
      let position = 0;
      for (const q of qs) {
        await tx.practiceSessionQuestion.create({
          data: { sessionId: created.id, questionId: q.id, position: position++,
            kind: q.kind, category: q.category, title: q.title,
            prompt: q.prompt, options: q.options as object },
        });
      }
    }
    return tx.practiceSession.findUniqueOrThrow({
      where: { id: created.id }, include: sessionInclude,
    });
  });
  res.status(201).json({ item: serializeSession(session as never) });
}));
router.get("/api/v1/users/me/practice/sessions", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.practiceSession.findMany({
    where: { userId }, orderBy: { createdAt: "desc" }, take: 100,
    include: { evaluation: { select: { score: true, coverage: true, status: true } },
      _count: { select: { questions: true, submissions: true } } },
  });
  res.json({ items });
}));
router.get("/api/v1/practice/sessions/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  let session = await ownSession(userId, id(req));
  // Server-side deadline enforcement on read.
  if (session.status === "IN_PROGRESS" && session.deadlineAt && session.deadlineAt < new Date()) {
    await db.practiceSession.update({
      where: { id: session.id },
      data: { status: "EXPIRED", submittedAt: new Date() },
    });
    await evaluateSession(db, session.id);
    session = await ownSession(userId, id(req));
  }
  res.json({ item: serializeSession(session as never) });
}));
for (const action of ["start", "pause", "resume", "submit", "cancel"] as const) {
  router.post(`/api/v1/practice/sessions/:id/${action}`, ...auth, writeLimit,
    asyncHandler(async (req, res) => {
      const userId = requireFullAccount(req);
      const session = await ownSession(userId, id(req));
      const now = new Date();
      if (action === "start") {
        if (!["CREATED", "READY"].includes(session.status)) {
          throw new ConflictError("INVALID_STATE", `Cannot start a ${session.status} session.`);
        }
        await db.practiceSession.update({
          where: { id: session.id },
          data: { status: "IN_PROGRESS", startedAt: now,
            deadlineAt: new Date(now.getTime() + session.durationMinutes * 60_000) },
        });
      } else if (action === "pause") {
        if (session.status !== "IN_PROGRESS") throw new ConflictError("INVALID_STATE", "Only in-progress sessions pause.");
        await db.practiceSession.update({
          where: { id: session.id }, data: { status: "PAUSED", pausedAt: now },
        });
      } else if (action === "resume") {
        if (session.status !== "PAUSED" || !session.pausedAt || !session.deadlineAt) {
          throw new ConflictError("INVALID_STATE", "Only paused sessions resume.");
        }
        const pausedMs = now.getTime() - session.pausedAt.getTime();
        await db.practiceSession.update({
          where: { id: session.id },
          data: { status: "IN_PROGRESS", pausedAt: null,
            pausedSeconds: session.pausedSeconds + Math.floor(pausedMs / 1000),
            deadlineAt: new Date(session.deadlineAt.getTime() + pausedMs) },
        });
      } else if (action === "cancel") {
        if (["COMPLETED", "CANCELLED"].includes(session.status)) {
          throw new ConflictError("INVALID_STATE", "Session already finished.");
        }
        await db.practiceSession.update({
          where: { id: session.id }, data: { status: "CANCELLED" },
        });
      } else {
        if (!["IN_PROGRESS", "PAUSED", "READY"].includes(session.status)) {
          throw new ConflictError("INVALID_STATE", `Cannot submit a ${session.status} session.`);
        }
        await db.practiceSession.update({
          where: { id: session.id },
          data: { status: "SUBMITTED", submittedAt: now },
        });
        await evaluateSession(db, session.id);
        await db.practiceSession.update({
          where: { id: session.id },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        await recordCareerActivity(userId, "interview_practice",
          session.id, `Completed ${session.category} practice session`);
        await notify(userId, "practice_evaluated",
          "Practice session evaluated. Scores are practice feedback, not hiring decisions.",
          `practice-eval:${session.id}`);
      }
      const updated = await ownSession(userId, session.id);
      res.json({ item: serializeSession(updated as never) });
    }));
}
router.put("/api/v1/practice/sessions/:id/questions/:questionId/answer",
  ...auth, writeLimit, asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const session = await ownSession(userId, id(req));
    if (!["IN_PROGRESS", "PAUSED", "READY"].includes(session.status)) {
      throw new ConflictError("SESSION_LOCKED",
        "Submitted sessions are immutable; start a new attempt.");
    }
    if (session.deadlineAt && session.deadlineAt < new Date() && session.status === "IN_PROGRESS") {
      throw new ConflictError("DEADLINE_PASSED", "The server deadline has passed.");
    }
    const body = z.object({
      text: z.string().max(50000).optional(),
      selectedOptions: z.array(z.string().max(500)).max(10).optional(),
      code: z.string().max(100000).optional(),
      language: z.string().max(30).optional(),
      marked: z.boolean().optional(),
      revision: z.number().int().min(1).optional(),
    }).parse(req.body ?? {});
    const sq = await db.practiceSessionQuestion.findFirst({
      where: { id: String(req.params.questionId), sessionId: session.id },
      include: { answer: true },
    });
    if (!sq) throw new NotFoundError("QUESTION_NOT_FOUND", "Question not in session.");
    if (sq.answer && body.revision && body.revision !== sq.answer.revision) {
      throw new ConflictError("REVISION_CONFLICT",
        "Answer changed elsewhere; reload before saving.");
    }
    const answer = await db.practiceAnswer.upsert({
      where: { sessionQuestionId: sq.id },
      update: { ...body, revision: { increment: 1 } },
      create: { sessionQuestionId: sq.id, userId, ...body },
    });
    res.json({ item: { revision: answer.revision, savedAt: answer.updatedAt } });
  }));
router.post("/api/v1/practice/sessions/:id/integrity-events",
  ...auth, writeLimit, asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const session = await ownSession(userId, id(req));
    const body = z.object({
      kind: z.enum(["focus_lost", "paste", "fullscreen_exit", "reconnect"]),
      detail: z.string().max(300).default(""),
    }).parse(req.body ?? {});
    await db.practiceIntegrityEvent.create({
      data: { sessionId: session.id, userId, ...body },
    });
    res.status(201).json({ item: { recorded: true,
      note: "Contextual signal for human review only; never automated misconduct determination." } });
  }));

// ---------- code execution (provider-gated) ----------
async function enqueueExecution(
  req: { user?: { id: string; isAnonymous?: boolean | null }; body: unknown },
  sessionId: string | null, kind: "run" | "submit",
) {
  const userId = requireFullAccount(req);
  const provider = executionProvider();
  if (!provider.available) {
    throw new UnavailableError("EXECUTION_UNAVAILABLE",
      "Code execution is not configured. An isolated execution service (Judge0/Piston-style) must be provisioned; code is never run in the API process and results are never fabricated.");
  }
  const body = z.object({
    problemId: z.string().max(80),
    language: z.string().max(30),
    sourceCode: z.string().min(1).max(100000),
    stdin: z.string().max(10000).default(""),
    idempotencyKey: z.string().max(120).optional(),
  }).parse(req.body ?? {});
  if (!LANGUAGES.some((l) => l.id === body.language)) {
    throw new ValidationError("Unsupported language.");
  }
  const problem = await db.codingProblem.findFirst({
    where: { id: body.problemId, status: "published" },
  });
  if (!problem) throw new NotFoundError("PROBLEM_NOT_FOUND", "Problem not found.");
  if (sessionId) await ownSession(userId, sessionId);
  const active = await db.executionJob.count({
    where: { userId, status: { in: ["QUEUED", "RUNNING"] } },
  });
  if (active >= 3) {
    throw new ConflictError("TOO_MANY_ACTIVE_JOBS",
      "Wait for running executions to finish (max 3 active).");
  }
  const submission = await db.codingSubmission.create({
    data: {
      userId, problemId: problem.id, problemVersion: problem.version,
      sessionId, language: body.language, sourceCode: body.sourceCode,
      kind, stdin: body.stdin, idempotencyKey: body.idempotencyKey,
    },
  });
  const job = await db.executionJob.create({
    data: { submissionId: submission.id, userId, provider: provider.name },
  });
  if (provider.name === "test-fixture") {
    await processExecutionJob(db, job.id, "test-inline");
  }
  // Real providers: apps/runner claims from the PG queue.
  return { jobId: job.id, submissionId: submission.id, status: "QUEUED",
    provider: provider.name };
}
router.post("/api/v1/practice/sessions/:id/run", ...auth, execLimit,
  asyncHandler(async (req, res) => {
    res.status(202).json({ item: await enqueueExecution(req, id(req), "run") });
  }));
router.post("/api/v1/practice/sessions/:id/submit-code", ...auth, execLimit,
  asyncHandler(async (req, res) => {
    res.status(202).json({ item: await enqueueExecution(req, id(req), "submit") });
  }));
router.post("/api/v1/practice/run", ...auth, execLimit,
  asyncHandler(async (req, res) => {
    res.status(202).json({ item: await enqueueExecution(req, null, "run") });
  }));
router.get("/api/v1/practice/execution-jobs/:id", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const job = await db.executionJob.findFirst({
    where: { id: id(req), userId }, include: { testResults: true },
  });
  if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Execution job not found.");
  const groups = new Map<string, { name: string; passed: number; total: number }>();
  for (const r of job.testResults) {
    const g = groups.get(r.groupName) ?? { name: r.groupName, passed: 0, total: 0 };
    g.total += 1; if (r.passed) g.passed += 1;
    groups.set(r.groupName, g);
  }
  res.json({ item: {
    id: job.id, status: job.status, outcome: job.outcome,
    stdout: job.stdout, stderr: job.stderr, compileOutput: job.compileOutput,
    runtimeMs: job.runtimeMs, memoryKb: job.memoryKb,
    testsPassed: job.testsPassed, testsTotal: job.testsTotal,
    testGroups: [...groups.values()], provider: job.provider,
    note: job.outcome === "SYSTEM_ERROR"
      ? "Infrastructure failure — not counted as a wrong answer."
      : "Hidden test inputs/outputs are never revealed.",
  } });
}));
router.get("/api/v1/users/me/practice/submissions", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.codingSubmission.findMany({
    where: { userId }, orderBy: { createdAt: "desc" }, take: 100,
    include: { problem: { select: { title: true, slug: true } },
      jobs: { orderBy: { createdAt: "desc" }, take: 1,
        select: { testsPassed: true, testsTotal: true, runtimeMs: true } } },
  });
  res.json({ items: items.map((s) => ({
    id: s.id, problemTitle: s.problem.title, language: s.language,
    kind: s.kind, status: s.status, outcome: s.outcome,
    testsPassed: s.jobs[0]?.testsPassed ?? null,
    testsTotal: s.jobs[0]?.testsTotal ?? null,
    runtimeMs: s.jobs[0]?.runtimeMs ?? null, createdAt: s.createdAt,
  })) });
}));

// ---------- feedback / peer / human evaluation ----------
router.post("/api/v1/practice/sessions/:id/feedback", ...auth, writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const session = await db.practiceSession.findUnique({
      where: { id: id(req) }, include: { participants: true },
    });
    if (!session) throw new NotFoundError("SESSION_NOT_FOUND", "Session not found.");
    const isOwner = session.userId === userId;
    const participant = session.participants.find(
      (p) => p.userId === userId && p.status === "ACCEPTED");
    if (!isOwner && !participant) {
      throw new ForbiddenError("NOT_AUTHORIZED",
        "Only the owner or an accepted participant can give feedback.");
    }
    if (isOwner && session.deliveryMode === "HUMAN") {
      throw new ForbiddenError("SELF_EVALUATION",
        "Formal human evaluation cannot be self-assigned.");
    }
    const body = z.object({
      strengths: z.array(z.string().max(300)).max(10).default([]),
      improvements: z.array(z.string().max(300)).max(10).default([]),
      criterionScores: z.record(z.string(), z.number().min(0).max(100)).default({}),
      note: z.string().max(2000).default(""),
    }).parse(req.body ?? {});
    const rubric = rubricForCategory(session.category);
    const existing = await db.practiceEvaluation.findUnique({
      where: { sessionId: session.id }, include: { criteria: true },
    });
    const scores: Record<string, number | null> = {};
    for (const c of existing?.criteria ?? []) scores[c.criterionKey] = c.score;
    Object.assign(scores, body.criterionScores);
    const scored = scoreRubric(rubric, scores);
    const evaluation = await db.practiceEvaluation.upsert({
      where: { sessionId: session.id },
      update: { score: scored.score, coverage: scored.coverage,
        strengths: body.strengths, improvements: body.improvements,
        evaluatorKind: isOwner ? "self" : "human",
        status: scored.coverage >= 1 ? "final" : "provisional" },
      create: { sessionId: session.id, userId: session.userId,
        rubricKey: rubric.key, rubricVersion: rubric.version,
        score: scored.score, coverage: scored.coverage,
        strengths: body.strengths, improvements: body.improvements,
        evaluatorKind: isOwner ? "self" : "human",
        status: scored.coverage >= 1 ? "final" : "provisional" },
    });
    for (const c of scored.criteria) {
      await db.practiceCriterionResult.upsert({
        where: { evaluationId_criterionKey: { evaluationId: evaluation.id, criterionKey: c.key } },
        update: { score: c.score },
        create: { evaluationId: evaluation.id, criterionKey: c.key,
          label: c.label, weight: c.weight, score: c.score,
          evaluator: isOwner ? "self" : "human" },
      });
    }
    if (participant) {
      await db.practiceParticipant.update({
        where: { id: participant.id }, data: { feedback: body.note },
      });
    }
    await auditStandalone({ actorId: userId, action: "practice.feedback",
      targetType: "PracticeSession", targetId: session.id,
      metadata: { evaluator: isOwner ? "self" : "human" } });
    res.json({ item: { score: scored.score, coverage: scored.coverage,
      criteria: scored.criteria, note: scored.note } });
  }));
router.post("/api/v1/practice/invitations", ...auth, writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    const body = z.object({
      sessionId: z.string().max(80),
      inviteeEmail: z.string().email(),
      role: z.enum(["PEER", "INTERVIEWER", "OBSERVER"]).default("PEER"),
    }).parse(req.body ?? {});
    const session = await ownSession(userId, body.sessionId);
    const invitee = await db.user.findUnique({ where: { email: body.inviteeEmail } });
    const participant = await db.practiceParticipant.create({
      data: { sessionId: session.id, userId: invitee?.id,
        inviteeEmail: body.inviteeEmail, role: body.role, invitedById: userId },
    });
    if (invitee) {
      await notify(invitee.id, "practice_invitation",
        "You were invited to a peer practice session.", `practice-invite:${participant.id}`);
    }
    res.status(201).json({ item: participant });
  }));
router.get("/api/v1/users/me/practice/invitations", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const items = await db.practiceParticipant.findMany({
    where: { userId }, orderBy: { createdAt: "desc" }, take: 50,
    include: { session: { select: { category: true, status: true, createdAt: true } } },
  });
  res.json({ items });
}));
for (const action of ["accept", "decline", "revoke"] as const) {
  router.post(`/api/v1/practice/invitations/:id/${action}`, ...auth, writeLimit,
    asyncHandler(async (req, res) => {
      const userId = requireFullAccount(req);
      const p = await db.practiceParticipant.findUnique({ where: { id: id(req) } });
      if (!p) throw new NotFoundError("INVITATION_NOT_FOUND", "Invitation not found.");
      if (action === "revoke") {
        if (p.invitedById !== userId) throw new ForbiddenError("NOT_AUTHORIZED", "Only the inviter can revoke.");
      } else if (p.userId !== userId) {
        throw new ForbiddenError("NOT_AUTHORIZED", "Only the invitee can respond.");
      }
      const updated = await db.practiceParticipant.update({
        where: { id: p.id },
        data: { status: action === "accept" ? "ACCEPTED" : action === "decline" ? "DECLINED" : "REVOKED" },
      });
      res.json({ item: updated });
    }));
}

// ---------- analytics / recommendations / admin ----------
router.get("/api/v1/users/me/practice/analytics", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const sessions = await db.practiceSession.findMany({
    where: { userId }, include: { evaluation: true },
  });
  const submissions = await db.codingSubmission.findMany({ where: { userId, kind: "submit" } });
  const scored = sessions.filter((s) => s.evaluation?.score !== null && s.evaluation?.score !== undefined);
  const byCategory = new Map<string, { category: string; sessions: number; total: number; scored: number }>();
  for (const s of sessions) {
    const g = byCategory.get(s.category) ?? { category: s.category, sessions: 0, total: 0, scored: 0 };
    g.sessions += 1;
    if (s.evaluation?.score !== null && s.evaluation?.score !== undefined) {
      g.total += s.evaluation.score; g.scored += 1;
    }
    byCategory.set(s.category, g);
  }
  res.json({ item: {
    started: sessions.length,
    completed: sessions.filter((s) => s.status === "COMPLETED").length,
    attempted: submissions.length,
    solved: new Set(submissions.filter((s) => s.outcome === "ACCEPTED").map((s) => s.problemId)).size,
    submissions: submissions.length,
    averageScore: scored.length
      ? Math.round(scored.reduce((a, s) => a + (s.evaluation!.score ?? 0), 0) / scored.length)
      : null,
    byCategory: [...byCategory.values()].map((g) => ({
      category: g.category, sessions: g.sessions,
      averageScore: g.scored ? Math.round(g.total / g.scored) : null,
    })),
    note: "Actual recorded practice only. Scores across rubric versions/categories are not directly comparable; no percentiles are fabricated.",
  } });
}));
router.get("/api/v1/users/me/practice/recommendations", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  const goal = await db.careerGoal.findFirst({
    where: { userId, isPrimary: true, status: "ACTIVE" },
    include: { role: true },
  });
  const items = [
    { kind: "template", title: "Coding Sprint", href: "/practice/demo",
      explanation: goal ? `Aligned to your ${goal.role.title} goal.` : "Build coding fluency with timed problems." },
    { kind: "template", title: "Behavioral STAR", href: "/practice/demo",
      explanation: "Prepare structured stories from your B15 behavioral notes." },
    { kind: "career", title: "Career roadmap", href: "/career",
      explanation: "Practice results feed B15 readiness only from actual evaluated sessions." },
  ];
  res.json({ items });
}));
router.get("/api/v1/admin/practice/health", ...auth, asyncHandler(async (req, res) => {
  const userId = requireFullAccount(req);
  await requirePlatformAdmin(userId);
  const provider = executionProvider();
  const [queued, running, failed, sessions, problems, questions] = await Promise.all([
    db.executionJob.count({ where: { status: "QUEUED" } }),
    db.executionJob.count({ where: { status: "RUNNING" } }),
    db.executionJob.count({ where: { status: "FAILED" } }),
    db.practiceSession.count(), db.codingProblem.count(), db.practiceQuestion.count(),
  ]);
  res.json({ item: { provider: provider.name, executionAvailable: provider.available,
    queued, running, failed, sessions, problems, questions,
    note: "No shell/private-code access from admin; retry is bounded and audited." } });
}));
router.post("/api/v1/admin/practice/jobs/:id/retry", ...auth, writeLimit,
  asyncHandler(async (req, res) => {
    const userId = requireFullAccount(req);
    await requirePlatformAdmin(userId);
    const job = await db.executionJob.findUnique({ where: { id: id(req) } });
    if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
    if (job.status !== "FAILED" || job.attempts >= 3) {
      throw new ConflictError("NOT_RETRYABLE", "Only failed jobs with attempts < 3 retry.");
    }
    await db.executionJob.update({
      where: { id: job.id }, data: { status: "QUEUED", errorCode: null },
    });
    await auditStandalone({ actorId: userId, action: "practice.job_retry",
      targetType: "ExecutionJob", targetId: job.id, metadata: {} });
    res.json({ item: { id: job.id, status: "QUEUED" } });
  }));
