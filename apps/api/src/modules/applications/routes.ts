import { createHash } from "node:crypto";
import express, { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { localMediaStorage, newStorageKey } from "../portfolio/media.js";
import {
  APPLICATION_STATUSES, activityTx, assertSafeUrl,
  canTransitionApplication, cleanText, isJobPubliclyEligible, jobInclude,
  jobPublicDto, notifyTx, pageMeta, pagination,
  signDocumentToken, validateScreeningAnswer, verifyDocumentToken,
} from "../jobs/core.js";
import {
  audit, canViewApplicationDocuments, ensurePipeline, moveApplicationStage,
  notifyTeamTx, requireOrgContext, stageKeyForStatus,
} from "../recruitment/core.js";

// B05 applications: private drafts, explicit-selection portfolio/evidence,
// document upload + signed download, transactional submission with snapshot,
// candidate tracking/withdrawal/interviews/analytics, and the minimum
// authorized organization transition/interview foundation B06 builds on.
// Recruiters never see drafts; candidates never see internal notes.

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}

const draftBody = z.object({
  fullName: z.string().max(160).optional(),
  email: z.string().max(200).optional(),
  phone: z.string().max(40).optional(),
  location: z.string().max(200).optional(),
  coverLetter: z.string().max(10000).optional(),
  links: z.record(z.string().max(40), z.string().max(1000)).optional(),
  includePortfolio: z.boolean().optional(),
  consentShare: z.boolean().optional(),
  documentIds: z.array(z.string().max(200)).max(10).optional(),
  evidenceIds: z.array(z.string().max(200)).max(20).optional(),
  projectEnrollmentIds: z.array(z.string().max(200)).max(20).optional(),
  answers: z.array(z.object({ questionId: z.string().max(200), value: z.unknown() })).max(20).optional(),
  version: z.number().int().min(1).optional(),
});

const applicationInclude = {
  job: { include: jobInclude },
  documents: true,
  evidenceSelections: true,
  answers: { orderBy: { createdAt: "asc" as const } },
  interviews: { orderBy: { scheduledAt: "asc" as const } },
  snapshot: true,
};

type AppRow = Awaited<ReturnType<typeof loadOwnApplication>>;
async function loadOwnApplication(id: string, userId: string) {
  const app = await db.jobApplication.findFirst({
    where: { id, candidateId: userId }, include: applicationInclude,
  });
  if (!app) throw new NotFoundError("APPLICATION_NOT_FOUND", "Application not found.");
  return app;
}

function documentDto(d: { id: string; kind: string; fileName: string; mimeType: string; sizeBytes: number; applicationId: string | null; createdAt: Date }) {
  return { id: d.id, kind: d.kind, fileName: d.fileName, mimeType: d.mimeType, sizeBytes: d.sizeBytes, applicationId: d.applicationId, createdAt: d.createdAt };
}
function interviewDto(i: {
  id: string; applicationId: string; scheduledAt: Date; timezone: string;
  durationMinutes: number; type: string; location: string | null;
  meetingUrl: string | null; status: string; rescheduleRequestedAt: Date | null;
  title?: string; kind?: string; instructions?: string | null;
}) {
  return {
    id: i.id, applicationId: i.applicationId, scheduledAt: i.scheduledAt,
    timezone: i.timezone, durationMinutes: i.durationMinutes, type: i.type,
    location: i.location, meetingUrl: i.meetingUrl, status: i.status,
    rescheduleRequestedAt: i.rescheduleRequestedAt,
    title: i.title ?? "", kind: i.kind ?? "technical",
    instructions: i.instructions ?? null,
  };
}
function applicationDto(app: NonNullable<AppRow>, detail = false) {
  const base: Record<string, unknown> = {
    id: app.id, source: app.source, status: app.status,
    job: app.job ? jobPublicDto(app.job) : null,
    external: app.source === "external"
      ? { company: app.externalCompany, title: app.externalTitle, url: app.externalUrl, appliedAt: app.externalAppliedAt, label: "Self-tracked external application — Aptiverse did not submit it" }
      : null,
    submittedAt: app.submittedAt, withdrawnAt: app.withdrawnAt,
    createdAt: app.createdAt, updatedAt: app.updatedAt, version: app.version,
    interviews: app.interviews.map(interviewDto),
  };
  if (detail) {
    base.candidate = {
      fullName: app.fullName, email: app.email, phone: app.phone,
      location: app.location, coverLetter: app.coverLetter, links: app.links,
      includePortfolio: app.includePortfolio, consentShare: app.consentShare,
    };
    base.documents = app.documents.map(documentDto);
    base.evidenceSelections = app.evidenceSelections.map((s) => ({
      id: s.id, kind: s.kind, evidenceId: s.evidenceId,
      projectEnrollmentId: s.projectEnrollmentId, snapshotData: s.snapshotData,
    }));
    base.answers = app.answers.map((a) => ({
      id: a.id, questionId: a.questionId, prompt: a.promptSnapshot,
      type: a.typeSnapshot, value: a.value,
    }));
    base.snapshot = app.snapshot ? { createdAt: app.snapshot.createdAt, data: app.snapshot.data } : null;
  }
  return base;
}

async function validateSelections(userId: string, evidenceIds: string[], projectIds: string[]) {
  const evidence = evidenceIds.length
    ? await db.skillEvidence.findMany({
        where: { id: { in: evidenceIds }, submission: { contributorId: userId } },
        select: { id: true, shareRevoked: true, visibility: true, criteriaPassed: true, criteriaTotal: true },
      })
    : [];
  if (evidence.length !== new Set(evidenceIds).size)
    throw new ValidationError("EVIDENCE_NOT_OWNED", "Selected evidence must belong to you.");
  if (evidence.some((e) => e.shareRevoked))
    throw new ValidationError("EVIDENCE_REVOKED", "Revoked evidence cannot be shared.");
  const projects = projectIds.length
    ? await db.projectEnrollment.findMany({
        where: { id: { in: projectIds }, userId },
        select: { id: true, status: true, project: { select: { title: true } } },
      })
    : [];
  if (projects.length !== new Set(projectIds).size)
    throw new ValidationError("PROJECT_NOT_OWNED", "Selected projects must belong to you.");
  return { evidence, projects };
}

async function applyDraftUpdate(appId: string, userId: string, body: z.infer<typeof draftBody>) {
  const app = await loadOwnApplication(appId, userId);
  if (app.status !== "DRAFT")
    throw new ConflictError("APPLICATION_LOCKED", "Submitted applications cannot be edited.");
  if (body.links) {
    for (const [k, v] of Object.entries(body.links)) assertSafeUrl(v, `links.${k}`);
  }
  const { evidence, projects } = await validateSelections(
    userId, body.evidenceIds ?? [], body.projectEnrollmentIds ?? [],
  );
  if (body.documentIds) {
    const docs = await db.applicationDocument.findMany({
      where: { id: { in: body.documentIds }, ownerId: userId }, select: { id: true },
    });
    if (docs.length !== new Set(body.documentIds).size)
      throw new ValidationError("DOCUMENT_NOT_OWNED", "Selected documents must belong to you.");
  }
  const questions = app.jobId
    ? await db.jobScreeningQuestion.findMany({ where: { jobId: app.jobId }, orderBy: { position: "asc" } })
    : [];
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const validatedAnswers = (body.answers ?? []).map((a) => {
    const q = questionById.get(a.questionId);
    if (!q) throw new ValidationError("SCREENING_UNKNOWN", "Answer references an unknown question.");
    // Draft answers may be incomplete: only type-check non-empty values.
    const empty = a.value === undefined || a.value === null || a.value === "" ||
      (Array.isArray(a.value) && a.value.length === 0);
    return { q, value: empty ? null : validateScreeningAnswer({ ...q, required: false }, a.value) };
  });

  await db.$transaction(async (tx) => {
    const data: Record<string, unknown> = { version: { increment: 1 } };
    if (body.fullName !== undefined) data.fullName = cleanText(body.fullName, 160);
    if (body.email !== undefined) data.email = cleanText(body.email, 200);
    if (body.phone !== undefined) data.phone = cleanText(body.phone, 40);
    if (body.location !== undefined) data.location = cleanText(body.location, 200);
    if (body.coverLetter !== undefined) data.coverLetter = cleanText(body.coverLetter, 10000);
    if (body.links !== undefined) data.links = body.links;
    if (body.includePortfolio !== undefined) data.includePortfolio = body.includePortfolio;
    if (body.consentShare !== undefined) data.consentShare = body.consentShare;
    const count = await tx.jobApplication.updateMany({
      where: { id: app.id, candidateId: userId, status: "DRAFT", ...(body.version ? { version: body.version } : {}) },
      data,
    });
    if (!count.count) throw new ConflictError("VERSION_CONFLICT", "Draft changed; reload and retry.");
    if (body.documentIds !== undefined) {
      await tx.applicationDocument.updateMany({
        where: { applicationId: app.id, ownerId: userId }, data: { applicationId: null },
      });
      if (body.documentIds.length)
        await tx.applicationDocument.updateMany({
          where: { id: { in: body.documentIds }, ownerId: userId }, data: { applicationId: app.id },
        });
    }
    if (body.evidenceIds !== undefined || body.projectEnrollmentIds !== undefined) {
      await tx.applicationEvidenceSelection.deleteMany({ where: { applicationId: app.id } });
      for (const e of evidence)
        await tx.applicationEvidenceSelection.create({
          data: { applicationId: app.id, kind: "evidence", evidenceId: e.id, snapshotData: { criteriaPassed: e.criteriaPassed, criteriaTotal: e.criteriaTotal } },
        });
      for (const p of projects)
        await tx.applicationEvidenceSelection.create({
          data: { applicationId: app.id, kind: "project", projectEnrollmentId: p.id, snapshotData: { title: p.project.title, status: p.status } },
        });
    }
    for (const { q, value } of validatedAnswers) {
      await tx.applicationAnswer.upsert({
        where: { applicationId_questionId: { applicationId: app.id, questionId: q.id } },
        update: { value: value as never, promptSnapshot: q.prompt, typeSnapshot: q.type },
        create: { applicationId: app.id, questionId: q.id, promptSnapshot: q.prompt, typeSnapshot: q.type, value: value as never },
      });
    }
  });
  return loadOwnApplication(app.id, userId);
}

// ---------- Draft creation ----------
router.post("/api/v1/jobs/:id/application-draft", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const job = await db.job.findUnique({ where: { id: String(req.params.id) } });
  if (!job || job.status === "DRAFT" || job.status === "ARCHIVED")
    throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  const existing = await db.jobApplication.findFirst({
    where: { candidateId: req.user!.id, jobId: job.id, source: "native", status: { not: "WITHDRAWN" } },
    include: applicationInclude,
  });
  if (existing) {
    res.json({ item: applicationDto(existing, true), existing: true });
    return;
  }
  if (!isJobPubliclyEligible(job))
    throw new ConflictError("JOB_NOT_ACCEPTING", "This job is not accepting applications.");
  if (job.applicationMethod === "external")
    throw new ConflictError("EXTERNAL_APPLICATION", "This employer accepts applications on their own site; track it as an external application instead.");
  const profile = await db.userProfile.findUnique({ where: { userId: req.user!.id } });
  try {
    const created = await db.$transaction(async (tx) => {
      const app = await tx.jobApplication.create({
        data: {
          candidateId: req.user!.id, jobId: job.id, source: "native", status: "DRAFT",
          fullName: profile?.displayName || req.user!.name || "",
          email: req.user!.email || "", location: profile?.location || "",
        },
      });
      await tx.applicationStatusHistory.create({
        data: { applicationId: app.id, fromStatus: null, toStatus: "DRAFT", actorId: req.user!.id, actorKind: "candidate" },
      });
      return app;
    });
    const full = await loadOwnApplication(created.id, req.user!.id);
    res.status(201).json({ item: applicationDto(full, true), existing: false });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const winner = await db.jobApplication.findFirst({
        where: { candidateId: req.user!.id, jobId: job.id, source: "native", status: { not: "WITHDRAWN" } },
        include: applicationInclude,
      });
      if (winner) { res.json({ item: applicationDto(winner, true), existing: true }); return; }
    }
    throw err;
  }
}));

router.get("/api/v1/me/application-drafts", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.jobApplication.findMany({
    where: { candidateId: req.user!.id, status: "DRAFT" },
    include: applicationInclude, orderBy: { updatedAt: "desc" }, take: 50,
  });
  res.json({ items: rows.map((r) => applicationDto(r, true)) });
}));

router.patch("/api/v1/me/applications/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(draftBody, req.body);
  const app = await applyDraftUpdate(String(req.params.id), req.user!.id, body);
  res.json({ item: applicationDto(app, true) });
}));

router.delete("/api/v1/me/applications/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  if (app.status !== "DRAFT")
    throw new ConflictError("APPLICATION_LOCKED", "Only drafts can be discarded; withdraw submitted applications instead.");
  await db.jobApplication.delete({ where: { id: app.id } });
  res.status(204).send();
}));

// ---------- Documents ----------
const DOC_TYPES: Record<string, { mime: string; ext: string }> = {
  pdf: { mime: "application/pdf", ext: "pdf" },
  doc: { mime: "application/msword", ext: "doc" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx" },
  txt: { mime: "text/plain", ext: "txt" },
  png: { mime: "image/png", ext: "png" },
  jpg: { mime: "image/jpeg", ext: "jpg" },
};
function sniffDocument(bytes: Buffer, fileName: string): { mime: string; ext: string } {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const declared = DOC_TYPES[ext];
  if (!declared) throw new ValidationError("DOCUMENT_TYPE_NOT_ALLOWED", "Allowed: PDF, DOC, DOCX, TXT, PNG, JPG.");
  const isPdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
  const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const ok =
    (ext === "pdf" && isPdf) || (ext === "docx" && isZip) || (ext === "doc" && isOle) ||
    (ext === "png" && isPng) || (ext === "jpg" && isJpg) ||
    (ext === "txt" && !bytes.includes(0));
  if (!ok) throw new ValidationError("DOCUMENT_TYPE_MISMATCH", "File content does not match its extension.");
  return declared;
}
const rawDocUpload = express.raw({ type: () => true, limit: "6mb" });
const MAX_DOC_BYTES = 5_000_000;

router.post("/api/v1/me/documents/:kind", requireAuth, sensitiveRateLimit, rawDocUpload, asyncHandler(async (req, res) => {
  const kind = String(req.params.kind);
  if (!["resume", "cover_letter", "supporting"].includes(kind))
    throw new ValidationError("INVALID_DOCUMENT_KIND", "Kind must be resume, cover_letter or supporting.");
  const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  if (!bytes.length) throw new ValidationError("DOCUMENT_EMPTY", "Upload is empty.");
  if (bytes.length > MAX_DOC_BYTES)
    throw new ValidationError("DOCUMENT_TOO_LARGE", `Document exceeds ${MAX_DOC_BYTES} bytes.`);
  const rawName = cleanText(String(req.headers["x-file-name"] ?? "document.pdf"), 160) || "document.pdf";
  const safeName = rawName.replace(/[/\\]/g, "_");
  const sniffed = sniffDocument(bytes, safeName);
  const storageKey = newStorageKey(sniffed.ext);
  await localMediaStorage.put(storageKey, bytes);
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const doc = await db.$transaction(async (tx) => {
    const asset = await tx.mediaAsset.create({
      data: {
        userId: req.user!.id, kind: `application-${kind}`, mimeType: sniffed.mime,
        sizeBytes: bytes.length, storageKey, fileName: safeName,
      },
    });
    return tx.applicationDocument.create({
      data: {
        ownerId: req.user!.id, mediaAssetId: asset.id, kind,
        fileName: safeName, mimeType: sniffed.mime, sizeBytes: bytes.length, checksum,
      },
    });
  });
  res.status(201).json({ item: documentDto(doc) });
}));

router.get("/api/v1/me/documents", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.applicationDocument.findMany({
    where: { ownerId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100,
  });
  // Also surface the B04 portfolio resume as a reusable document reference.
  const portfolio = await db.portfolio.findUnique({
    where: { userId: req.user!.id }, select: { resumeMediaId: true },
  });
  res.json({
    items: rows.map(documentDto),
    portfolioResumeMediaId: portfolio?.resumeMediaId ?? null,
  });
}));

router.delete("/api/v1/me/documents/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const doc = await db.applicationDocument.findFirst({
    where: { id: String(req.params.id), ownerId: req.user!.id },
    include: { application: { select: { status: true } }, mediaAsset: { select: { id: true, storageKey: true } } },
  });
  if (!doc) throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
  if (doc.application && doc.application.status !== "DRAFT")
    throw new ConflictError("DOCUMENT_LOCKED", "Documents attached to a submitted application are retained with it.");
  await db.mediaAsset.delete({ where: { id: doc.mediaAsset.id } });
  await localMediaStorage.delete(doc.mediaAsset.storageKey);
  res.status(204).send();
}));

async function documentAccess(docId: string, userId: string) {
  const doc = await db.applicationDocument.findUnique({
    where: { id: docId },
    include: {
      mediaAsset: { select: { storageKey: true } },
      application: {
        select: {
          id: true, status: true,
          job: { select: { id: true, organizationId: true } },
        },
      },
    },
  });
  if (!doc) throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
  if (doc.ownerId === userId) return { doc, orgId: null as string | null };
  // B06 document policy: submitted applications only, permission matrix +
  // job scope (viewer never; interviewer only with document grant or
  // interview participation; hiring manager team jobs only).
  if (doc.application && doc.application.status !== "DRAFT" && doc.application.job) {
    try {
      const ctx = await requireOrgContext(doc.application.job.organizationId, userId);
      const allowed = await canViewApplicationDocuments(ctx, {
        id: doc.application.id, job: { id: doc.application.job.id },
      });
      if (allowed) return { doc, orgId: doc.application.job.organizationId };
    } catch { /* fall through to 404 */ }
  }
  throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
}

router.post("/api/v1/me/documents/:id/download-link", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const { doc, orgId } = await documentAccess(String(req.params.id), req.user!.id);
  if (orgId)
    await audit({
      organizationId: orgId, actorId: req.user!.id,
      action: "candidate.document_access", entityType: "document",
      entityId: doc.id, metadata: { kind: doc.kind },
    });
  const token = signDocumentToken(doc.id, req.user!.id, 300);
  res.json({
    item: {
      url: `/api/v1/application-documents/${doc.id}/download?token=${encodeURIComponent(token)}`,
      expiresInSeconds: 300,
    },
  });
}));

router.get("/api/v1/application-documents/:id/download", asyncHandler(async (req, res) => {
  const token = String(req.query.token ?? "");
  if (!verifyDocumentToken(token, String(req.params.id)))
    throw new ForbiddenError("DOCUMENT_LINK_INVALID", "Download link is invalid or expired.");
  const doc = await db.applicationDocument.findUnique({
    where: { id: String(req.params.id) },
    include: { mediaAsset: { select: { storageKey: true } } },
  });
  if (!doc) throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document not found.");
  const bytes = await localMediaStorage.get(doc.mediaAsset.storageKey);
  if (!bytes) throw new NotFoundError("DOCUMENT_NOT_FOUND", "Document bytes are unavailable.");
  const preview = String(req.query.preview ?? "") === "1" && doc.mimeType === "application/pdf";
  res.setHeader("Content-Type", preview ? "application/pdf" : doc.mimeType);
  res.setHeader("Content-Disposition", `${preview ? "inline" : "attachment"}; filename="${doc.fileName.replace(/["/\\]/g, "")}"`);
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(bytes);
}));

// ---------- Submission ----------
async function submitApplication(appId: string, userId: string, idempotencyKey?: string) {
  const app = await loadOwnApplication(appId, userId);
  if (app.status !== "DRAFT") {
    if (idempotencyKey && app.idempotencyKey === idempotencyKey)
      return { app, idempotent: true };
    throw new ConflictError("ALREADY_SUBMITTED", "This application was already submitted.");
  }
  if (!app.jobId || !app.job) throw new ValidationError("APPLICATION_NO_JOB", "Draft has no job.");
  const job = await db.job.findUniqueOrThrow({ where: { id: app.jobId }, include: jobInclude });
  // Eligibility is re-checked at submission time, not draft creation.
  if (!isJobPubliclyEligible(job))
    throw new ConflictError("JOB_NOT_ACCEPTING", "This job is no longer accepting applications.");
  if (job.applicationMethod === "external")
    throw new ConflictError("EXTERNAL_APPLICATION", "This employer accepts applications on their own site.");
  if (!app.fullName.trim() || !app.email.trim())
    throw new ValidationError("CANDIDATE_INFO_REQUIRED", "Full name and email are required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(app.email))
    throw new ValidationError("INVALID_EMAIL", "A valid email is required.");
  if (!app.consentShare)
    throw new ValidationError("CONSENT_REQUIRED", "Explicit consent to share this application with the employer is required.");
  const questions = await db.jobScreeningQuestion.findMany({
    where: { jobId: job.id }, orderBy: { position: "asc" },
  });
  const answerByQuestion = new Map(app.answers.map((a) => [a.questionId, a.value]));
  const validated = questions.map((q) => ({
    q, value: validateScreeningAnswer(q, answerByQuestion.get(q.id)),
  }));
  const evidenceIds = app.evidenceSelections.filter((s) => s.kind === "evidence").map((s) => s.evidenceId!);
  const projectIds = app.evidenceSelections.filter((s) => s.kind === "project").map((s) => s.projectEnrollmentId!);
  const { evidence, projects } = await validateSelections(userId, evidenceIds, projectIds);
  const profile = await db.userProfile.findUnique({ where: { userId } });
  const portfolio = await db.portfolio.findUnique({ where: { userId } });
  const snapshotData = {
    submittedAt: new Date().toISOString(),
    candidate: {
      fullName: app.fullName, email: app.email, phone: app.phone,
      location: app.location, coverLetter: app.coverLetter, links: app.links,
    },
    profile: app.includePortfolio && profile
      ? { handle: profile.handle, headline: profile.headline, summary: profile.summary, location: profile.location }
      : null,
    portfolioIncluded: app.includePortfolio,
    portfolioStatus: portfolio?.status ?? null,
    documents: app.documents.map(documentDto),
    evidence: evidence.map((e) => ({ id: e.id, criteriaPassed: e.criteriaPassed, criteriaTotal: e.criteriaTotal })),
    projects: projects.map((p) => ({ id: p.id, title: p.project.title, status: p.status })),
    job: { id: job.id, title: job.title, organization: job.organization.name, slug: job.slug },
    consentShare: true,
    note: "Snapshot of explicitly shared material. Live evidence revocation/privacy still overrides display.",
  };
  const pipeline = await ensurePipeline(job.organization.id, job.id).catch(() => null);
  const appliedStage = pipeline?.stages.find((st) => st.key === "applied");
  try {
    await db.$transaction(async (tx) => {
      const count = await tx.jobApplication.updateMany({
        where: { id: app.id, candidateId: userId, status: "DRAFT", version: app.version },
        data: {
          status: "SUBMITTED", submittedAt: new Date(), version: { increment: 1 },
          ...(appliedStage ? { currentStageId: appliedStage.id, stageEnteredAt: new Date() } : {}),
          ...(idempotencyKey ? { idempotencyKey } : {}),
        },
      });
      if (!count.count) throw new ConflictError("VERSION_CONFLICT", "Application changed; reload and retry.");
      await tx.applicationSnapshot.create({
        data: { applicationId: app.id, data: snapshotData as never },
      });
      for (const { q, value } of validated) {
        await tx.applicationAnswer.upsert({
          where: { applicationId_questionId: { applicationId: app.id, questionId: q.id } },
          update: { value: value as never, promptSnapshot: q.prompt, typeSnapshot: q.type },
          create: { applicationId: app.id, questionId: q.id, promptSnapshot: q.prompt, typeSnapshot: q.type, value: value as never },
        });
      }
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: app.id, fromStatus: "DRAFT", toStatus: "SUBMITTED",
          actorId: userId, actorKind: "candidate",
          dedupeKey: `app:${app.id}:submitted`,
        },
      });
      await notifyTx(tx, {
        userId, type: "application_submitted",
        text: `Application submitted for ${job.title} at ${job.organization.name}.`,
        href: "/applications", dedupeKey: `app:${app.id}:submitted:notify`,
      });
      await activityTx(tx, {
        userId, type: "application_submitted", entityId: app.id,
        title: `Applied to ${job.title}`, idempotencyKey: `app:${app.id}:submitted`,
      });
      await notifyTeamTx(tx, {
        organizationId: job.organization.id, jobId: job.id,
        type: "application_received",
        text: `New application received for ${job.title}.`,
        href: `/hire/jobs/${job.id}`,
        dedupeBase: `app:${app.id}:received`,
      });
    });
  } catch (err) {
    if (isUniqueViolation(err))
      throw new ConflictError("DUPLICATE_APPLICATION", "You already have an active application for this job.");
    throw err;
  }
  return { app: await loadOwnApplication(app.id, userId), idempotent: false };
}

router.post("/api/v1/me/applications/:id/submit", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ idempotencyKey: z.string().min(8).max(200).optional() }), req.body ?? {});
  const { app, idempotent } = await submitApplication(String(req.params.id), req.user!.id, body.idempotencyKey);
  res.json({ item: applicationDto(app, true), idempotent });
}));

// Direct apply: create-or-reuse draft, apply fields, submit — one explicit action.
router.post("/api/v1/jobs/:id/applications", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(draftBody.extend({ idempotencyKey: z.string().min(8).max(200).optional() }), req.body ?? {});
  const job = await db.job.findUnique({ where: { id: String(req.params.id) } });
  if (!job || job.status === "DRAFT" || job.status === "ARCHIVED")
    throw new NotFoundError("JOB_NOT_FOUND", "Job not found.");
  let existing = await db.jobApplication.findFirst({
    where: { candidateId: req.user!.id, jobId: job.id, source: "native", status: { not: "WITHDRAWN" } },
  });
  if (existing && existing.status !== "DRAFT") {
    if (body.idempotencyKey && existing.idempotencyKey === body.idempotencyKey) {
      const full = await loadOwnApplication(existing.id, req.user!.id);
      res.json({ item: applicationDto(full, true), idempotent: true });
      return;
    }
    throw new ConflictError("DUPLICATE_APPLICATION", "You already applied to this job.");
  }
  if (!existing) {
    if (!isJobPubliclyEligible(job))
      throw new ConflictError("JOB_NOT_ACCEPTING", "This job is not accepting applications.");
    try {
      existing = await db.jobApplication.create({
        data: { candidateId: req.user!.id, jobId: job.id, source: "native", status: "DRAFT" },
      });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      existing = await db.jobApplication.findFirstOrThrow({
        where: { candidateId: req.user!.id, jobId: job.id, source: "native", status: { not: "WITHDRAWN" } },
      });
    }
  }
  const { idempotencyKey, version: _v, ...draft } = body;
  await applyDraftUpdate(existing.id, req.user!.id, draft);
  const { app, idempotent } = await submitApplication(existing.id, req.user!.id, idempotencyKey);
  res.status(idempotent ? 200 : 201).json({ item: applicationDto(app, true), idempotent });
}));

// ---------- Candidate tracking ----------
router.get("/api/v1/me/applications", requireAuth, asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query as Record<string, unknown>);
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const tab = typeof req.query.tab === "string" ? req.query.tab : undefined;
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : "";
  const sort = typeof req.query.sort === "string" ? req.query.sort : "updated";
  const where: Record<string, unknown> = { candidateId: req.user!.id };
  if (status && (APPLICATION_STATUSES as readonly string[]).includes(status)) where.status = status;
  if (tab === "active") where.status = { in: ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "COMPLETED", "OFFERED"] };
  if (tab === "drafts") where.status = "DRAFT";
  if (tab === "closed") where.status = { in: ["HIRED", "REJECTED", "WITHDRAWN"] };
  if (tab === "interviews") where.status = "INTERVIEW_SCHEDULED";
  if (tab === "offers") where.status = { in: ["OFFERED", "HIRED"] };
  if (q) where.OR = [
    { job: { title: { contains: q, mode: "insensitive" } } },
    { job: { organization: { name: { contains: q, mode: "insensitive" } } } },
    { externalTitle: { contains: q, mode: "insensitive" } },
    { externalCompany: { contains: q, mode: "insensitive" } },
  ];
  const orderBy = sort === "submitted"
    ? [{ submittedAt: "desc" as const }, { updatedAt: "desc" as const }]
    : [{ updatedAt: "desc" as const }];
  const [total, rows] = await Promise.all([
    db.jobApplication.count({ where: where as never }),
    db.jobApplication.findMany({ where: where as never, include: applicationInclude, orderBy, skip, take: limit }),
  ]);
  res.json({ items: rows.map((r) => applicationDto(r)), meta: pageMeta(total, page, limit) });
}));

async function applicationSummary(userId: string) {
  const grouped = await db.jobApplication.groupBy({
    by: ["status"], where: { candidateId: userId }, _count: { _all: true },
  });
  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  const count = (s: string) => byStatus[s] ?? 0;
  const submitted = grouped.filter((g) => g.status !== "DRAFT").reduce((a, g) => a + g._count._all, 0);
  const responded = count("UNDER_REVIEW") + count("SHORTLISTED") + count("INTERVIEW_SCHEDULED") +
    count("COMPLETED") + count("OFFERED") + count("HIRED") + count("REJECTED");
  const upcomingInterviews = await db.applicationInterview.count({
    where: {
      application: { candidateId: userId }, status: "scheduled",
      scheduledAt: { gte: new Date() },
    },
  });
  return {
    byStatus,
    total: submitted + count("DRAFT"),
    drafts: count("DRAFT"),
    active: count("SUBMITTED") + count("UNDER_REVIEW") + count("SHORTLISTED") +
      count("INTERVIEW_SCHEDULED") + count("COMPLETED") + count("OFFERED"),
    closed: count("HIRED") + count("REJECTED") + count("WITHDRAWN"),
    interviews: count("INTERVIEW_SCHEDULED"),
    upcomingInterviews,
    offers: count("OFFERED") + count("HIRED"),
    submitted,
    // Response = moved beyond SUBMITTED (or rejected) by the employer.
    // Denominator excludes drafts and withdrawn-before-response is counted
    // in submitted; rate is null until at least 3 submissions (small-sample).
    responseRate: submitted >= 3 ? Math.round((responded / submitted) * 100) : null,
    responseRateNote: submitted >= 3
      ? "Share of submitted applications that moved beyond Submitted."
      : "Response rate appears after at least 3 submitted applications.",
  };
}
router.get("/api/v1/me/applications/summary", requireAuth, asyncHandler(async (req, res) => {
  res.json({ item: await applicationSummary(req.user!.id) });
}));
router.get("/api/v1/me/application-analytics", requireAuth, asyncHandler(async (req, res) => {
  const summary = await applicationSummary(req.user!.id);
  const since = new Date(Date.now() - 84 * 86_400_000);
  const rows = await db.jobApplication.findMany({
    where: { candidateId: req.user!.id, submittedAt: { gte: since } },
    select: { submittedAt: true },
  });
  const weekly = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(since.getTime() + i * 7 * 86_400_000);
    const end = new Date(start.getTime() + 7 * 86_400_000);
    return {
      weekStart: start.toISOString().slice(0, 10),
      submitted: rows.filter((r) => r.submittedAt && r.submittedAt >= start && r.submittedAt < end).length,
    };
  });
  res.json({ item: { ...summary, weekly } });
}));

router.get("/api/v1/me/applications/:id", requireAuth, asyncHandler(async (req, res) => {
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  res.json({ item: applicationDto(app, true) });
}));

router.get("/api/v1/me/applications/:id/timeline", requireAuth, asyncHandler(async (req, res) => {
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  const history = await db.applicationStatusHistory.findMany({
    where: { applicationId: app.id }, orderBy: { createdAt: "asc" },
    // internalNote deliberately not selected: candidate-visible timeline only.
    select: { id: true, fromStatus: true, toStatus: true, actorKind: true, candidateNote: true, createdAt: true },
  });
  res.json({ items: history });
}));

router.post("/api/v1/me/applications/:id/withdraw", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  if (app.status === "WITHDRAWN") {
    res.json({ item: applicationDto(app, true), idempotent: true });
    return;
  }
  if (!canTransitionApplication(app.status, "WITHDRAWN"))
    throw new ConflictError("INVALID_APPLICATION_TRANSITION", `A ${app.status} application cannot be withdrawn.`);
  const withdrawPipeline = app.job
    ? await ensurePipeline(app.job.organization.id, app.job.id).catch(() => null)
    : null;
  const withdrawnStage = withdrawPipeline?.stages.find((st) => st.key === "withdrawn");
  await db.$transaction(async (tx) => {
    const count = await tx.jobApplication.updateMany({
      where: { id: app.id, candidateId: req.user!.id, status: app.status, version: app.version },
      data: {
        status: "WITHDRAWN", withdrawnAt: new Date(), version: { increment: 1 },
        ...(withdrawnStage ? { currentStageId: withdrawnStage.id, stageEnteredAt: new Date() } : {}),
      },
    });
    if (!count.count) throw new ConflictError("VERSION_CONFLICT", "Application changed; reload and retry.");
    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id, fromStatus: app.status, toStatus: "WITHDRAWN",
        actorId: req.user!.id, actorKind: "candidate",
        dedupeKey: `app:${app.id}:withdrawn:${app.version}`,
      },
    });
    await notifyTx(tx, {
      userId: req.user!.id, type: "application_withdrawn",
      text: "Application withdrawn.", href: "/applications",
      dedupeKey: `app:${app.id}:withdrawn:notify:${app.version}`,
    });
    if (app.job)
      await notifyTeamTx(tx, {
        organizationId: app.job.organization.id, jobId: app.job.id,
        type: "application_withdrawn",
        text: `A candidate withdrew from ${app.job.title}.`,
        href: `/hire/jobs/${app.job.id}`,
        dedupeBase: `app:${app.id}:withdrawn:team:${app.version}`,
      });
  });
  const full = await loadOwnApplication(app.id, req.user!.id);
  res.json({ item: applicationDto(full, true), idempotent: false });
}));

// Candidate transition guard: anything except withdraw is forbidden here.
router.post("/api/v1/me/applications/:id/transition", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ toStatus: z.enum(APPLICATION_STATUSES) }), req.body);
  if (body.toStatus !== "WITHDRAWN")
    throw new ForbiddenError("CANDIDATE_TRANSITION_FORBIDDEN", "Candidates cannot set this status; only the hiring organization can.");
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  if (!canTransitionApplication(app.status, "WITHDRAWN"))
    throw new ConflictError("INVALID_APPLICATION_TRANSITION", `A ${app.status} application cannot be withdrawn.`);
  res.redirect(307, `/api/v1/me/applications/${app.id}/withdraw`);
}));

// ---------- External tracking (labelled, never employer-confirmed) ----------
router.post("/api/v1/me/external-applications", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    company: z.string().min(1).max(200),
    title: z.string().min(1).max(200),
    url: z.string().max(1000).nullable().optional(),
    appliedAt: z.string().datetime().optional(),
    status: z.enum(["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "OFFERED", "HIRED", "REJECTED"]).optional().default("SUBMITTED"),
  }), req.body);
  const app = await db.jobApplication.create({
    data: {
      candidateId: req.user!.id, source: "external", status: body.status,
      externalCompany: cleanText(body.company, 200), externalTitle: cleanText(body.title, 200),
      externalUrl: assertSafeUrl(body.url, "url"),
      externalAppliedAt: body.appliedAt ? new Date(body.appliedAt) : new Date(),
      submittedAt: body.appliedAt ? new Date(body.appliedAt) : new Date(),
      fullName: req.user!.name || "", email: req.user!.email || "",
    },
    include: applicationInclude,
  });
  res.status(201).json({ item: applicationDto(app, true) });
}));
router.patch("/api/v1/me/external-applications/:id", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    status: z.enum(APPLICATION_STATUSES).optional(),
    company: z.string().min(1).max(200).optional(),
    title: z.string().min(1).max(200).optional(),
  }), req.body);
  const app = await loadOwnApplication(String(req.params.id), req.user!.id);
  if (app.source !== "external")
    throw new ForbiddenError("NOT_EXTERNAL", "Native application status is set by the hiring organization.");
  const updated = await db.jobApplication.update({
    where: { id: app.id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.company ? { externalCompany: cleanText(body.company, 200) } : {}),
      ...(body.title ? { externalTitle: cleanText(body.title, 200) } : {}),
      version: { increment: 1 },
    },
    include: applicationInclude,
  });
  res.json({ item: applicationDto(updated, true) });
}));

// ---------- Interviews (candidate read + reschedule request) ----------
router.get("/api/v1/me/interviews", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.applicationInterview.findMany({
    where: { application: { candidateId: req.user!.id } },
    include: { application: { include: { job: { include: jobInclude } } } },
    orderBy: { scheduledAt: "asc" }, take: 100,
  });
  res.json({
    items: rows.map((r) => ({
      ...interviewDto(r),
      job: r.application.job ? jobPublicDto(r.application.job) : null,
      applicationStatus: r.application.status,
    })),
  });
}));
router.post("/api/v1/me/interviews/:id/reschedule-request", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ reason: z.string().min(1).max(1000) }), req.body);
  const interview = await db.applicationInterview.findFirst({
    where: { id: String(req.params.id), application: { candidateId: req.user!.id } },
  });
  if (!interview) throw new NotFoundError("INTERVIEW_NOT_FOUND", "Interview not found.");
  if (interview.status !== "scheduled")
    throw new ConflictError("INTERVIEW_NOT_SCHEDULED", "Only scheduled interviews can be rescheduled.");
  const updated = await db.applicationInterview.update({
    where: { id: interview.id },
    data: { status: "reschedule_requested", rescheduleRequestedAt: new Date(), rescheduleReason: cleanText(body.reason, 1000) },
  });
  res.json({ item: interviewDto(updated) });
}));

// ---------- Organization transition (B06 policy; interview creation lives
// in modules/interviews, pipeline moves in modules/recruitment) ----------
router.post("/api/v1/organizations/:id/applications/:applicationId/transition", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    toStatus: z.enum(APPLICATION_STATUSES),
    candidateNote: z.string().max(2000).optional(),
    internalNote: z.string().max(5000).optional(),
    rejectionReasonCode: z.enum([
      "role_filled", "skills_mismatch", "experience_mismatch", "assessment",
      "interview", "compensation", "location", "other",
    ]).optional(),
    version: z.number().int().min(1).optional(),
    confirm: z.boolean().optional(),
  }), req.body);
  if (body.toStatus === "DRAFT" || body.toStatus === "SUBMITTED" || body.toStatus === "WITHDRAWN")
    throw new ForbiddenError("ORG_TRANSITION_FORBIDDEN", "Organizations cannot set this status.");
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  const applicationId = String(req.params.applicationId);
  const app = await db.jobApplication.findFirst({
    where: { id: applicationId, job: { organizationId: ctx.organizationId }, status: { not: "DRAFT" } },
    select: { id: true, status: true, version: true },
  });
  if (!app) throw new NotFoundError("APPLICATION_NOT_FOUND", "Application not found.");
  if (app.status === body.toStatus) {
    res.json({ item: { id: app.id, status: app.status, version: app.version }, idempotent: true });
    return;
  }
  if (!canTransitionApplication(app.status, body.toStatus))
    throw new ConflictError("INVALID_APPLICATION_TRANSITION", `Cannot move ${app.status} to ${body.toStatus}.`);
  if (body.toStatus === "HIRED")
    throw new ConflictError("HIRING_CONFIRMATION_REQUIRED", "Use confirm-hiring after the candidate accepts an offer.");
  if (body.toStatus === "REJECTED" && body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Rejection is a human decision; confirm explicitly with a reason code.");
  if (body.toStatus === "OFFERED") {
    const sent = await db.jobOffer.findFirst({
      where: { applicationId, status: { in: ["sent", "accepted"] } },
    });
    if (!sent)
      throw new ConflictError("OFFER_REQUIRED", "Send an approved offer before marking a candidate offered.");
  }
  const stageKey = stageKeyForStatus(body.toStatus);
  const item = await moveApplicationStage({
    ctx, applicationId, toStageKey: stageKey,
    candidateNote: body.candidateNote, internalNote: body.internalNote,
    rejectionReasonCode: body.rejectionReasonCode, version: body.version,
    ...(body.toStatus === "OFFERED" ? { gateBypass: "offer" as const } : {}),
  });
  res.json({ item: { id: item.id, status: item.status, version: item.version }, idempotent: item.idempotent });
}));

// Owned evidence/project options for explicit application selection.
router.get("/api/v1/me/application-options", requireAuth, asyncHandler(async (req, res) => {
  const [evidence, projects] = await Promise.all([
    db.skillEvidence.findMany({
      where: { submission: { contributorId: req.user!.id } },
      orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, shareRevoked: true, visibility: true, criteriaPassed: true, criteriaTotal: true, createdAt: true },
    }),
    db.projectEnrollment.findMany({
      where: { userId: req.user!.id },
      orderBy: { lastActivityAt: "desc" }, take: 100,
      select: { id: true, status: true, project: { select: { title: true } } },
    }),
  ]);
  res.json({
    evidence: evidence.map((e) => ({ ...e, eligible: !e.shareRevoked })),
    projects: projects.map((p) => ({ id: p.id, status: p.status, title: p.project.title })),
  });
}));
