import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { cleanText, notifyTx } from "../jobs/core.js";
import {
  audit, auditTx, moveApplicationStage, notifyTeamTx,
  requireApplicationAccess, requireJobScope, requireOrgContext,
  requireOrgWritable, requirePermission, visibleJobIds, type OrgContext,
} from "../recruitment/core.js";

// B06 offers: draft → pending_approval → approved → sent →
// accepted/declined/withdrawn/expired. Sent revisions are immutable;
// revising creates a new revision and requires re-approval + re-send.
// Acceptance is NOT hiring: confirm-hiring is a separate human action.
// No e-signature is claimed anywhere.

export const router = Router();

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success)
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  return r.data;
}
const offerBody = z.object({
  title: z.string().min(2).max(200),
  employmentType: z.enum(["full-time", "part-time", "internship", "contract", "freelance"]).optional().default("full-time"),
  location: z.string().max(200).optional().default(""),
  compensationAmount: z.number().int().min(0),
  currency: z.string().length(3).optional().default("INR"),
  compensationPeriod: z.enum(["year", "month", "hour"]).optional().default("year"),
  startDate: z.string().datetime().nullable().optional(),
  terms: z.string().max(10000).optional().default(""),
  expiresAt: z.string().datetime().nullable().optional(),
});
type OfferRow = Awaited<ReturnType<typeof loadOrgOffer>>;
function offerDto(offer: NonNullable<OfferRow>, opts: { candidate?: boolean } = {}) {
  const current = offer.revisions.find((r) => r.revisionNumber === offer.currentRevision)
    ?? offer.revisions[0];
  return {
    id: offer.id, organizationId: offer.organizationId,
    applicationId: offer.applicationId, jobId: offer.jobId,
    status: offer.status, currentRevision: offer.currentRevision,
    createdById: opts.candidate ? null : offer.createdById,
    approvedById: opts.candidate ? null : offer.approvedById,
    approvedAt: offer.approvedAt, sentAt: offer.sentAt,
    expiresAt: offer.expiresAt, acceptedAt: offer.acceptedAt,
    declinedAt: offer.declinedAt, withdrawnAt: offer.withdrawnAt,
    version: offer.version, createdAt: offer.createdAt, updatedAt: offer.updatedAt,
    current: current
      ? {
          revisionNumber: current.revisionNumber, title: current.title,
          employmentType: current.employmentType, location: current.location,
          compensationAmount: current.compensationAmount,
          currency: current.currency,
          compensationPeriod: current.compensationPeriod,
          startDate: current.startDate, terms: current.terms,
          status: current.status, createdAt: current.createdAt,
        }
      : null,
    revisions: opts.candidate
      ? offer.revisions
          .filter((r) => r.status === "sent" || r.revisionNumber === offer.currentRevision)
          .map((r) => ({ revisionNumber: r.revisionNumber, status: r.status, createdAt: r.createdAt }))
      : offer.revisions.map((r) => ({
          revisionNumber: r.revisionNumber, title: r.title,
          compensationAmount: r.compensationAmount, currency: r.currency,
          compensationPeriod: r.compensationPeriod, status: r.status,
          createdAt: r.createdAt, createdById: r.createdById,
        })),
    ...(offer.application
      ? {
          candidateName: offer.application.fullName,
          jobTitle: offer.application.job?.title,
          organizationName: offer.application.job?.organization?.name,
        }
      : {}),
    note: "Offer acceptance records the candidate response in Aptiverse; it is not an e-signature and does not by itself mark the candidate hired.",
  };
}
async function loadOrgOffer(organizationId: string, offerId: string) {
  return db.jobOffer.findFirst({
    where: { id: offerId, organizationId },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
  });
}
/** Lazy expiry: sent offers past expiresAt become expired (audited). */
async function expireOfferIfNeeded(offer: NonNullable<OfferRow>) {
  if (offer.status !== "sent" || !offer.expiresAt || offer.expiresAt > new Date())
    return offer;
  await db.$transaction(async (tx) => {
    const count = await tx.jobOffer.updateMany({
      where: { id: offer.id, status: "sent" },
      data: { status: "expired", version: { increment: 1 } },
    });
    if (!count.count) return;
    await auditTx(tx, {
      organizationId: offer.organizationId, actorId: null,
      action: "offer.expire", entityType: "offer", entityId: offer.id,
      metadata: { jobId: offer.jobId },
    });
    await notifyTx(tx, {
      userId: offer.application.candidateId, type: "offer_expired",
      text: "An offer expired before a response was recorded.",
      href: "/applications", dedupeKey: `offer:${offer.id}:expired:notify`,
    });
  });
  return (await loadOrgOffer(offer.organizationId, offer.id))!;
}
async function requireOfferScope(ctx: OrgContext, offer: NonNullable<OfferRow>, permission: "offers.create" | "offers.approve" | "candidates.review") {
  requirePermission(ctx, permission);
  if (ctx.role === "interviewer" || ctx.role === "viewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Offers are not visible to interviewer/viewer roles.");
  if (ctx.role === "hiring_manager")
    await requireJobScope(ctx, offer.jobId, permission === "candidates.review" ? "candidates.review" : permission);
}

router.post("/api/v1/organizations/:id/applications/:applicationId/offers", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "offers.create");
  const body = parse(offerBody, req.body);
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "offers.create");
  if (!["SHORTLISTED", "INTERVIEW_SCHEDULED", "COMPLETED"].includes(app.status))
    throw new ConflictError("OFFER_TOO_EARLY", "Offers require a shortlisted/interview-stage candidate.");
  if (body.expiresAt && new Date(body.expiresAt) <= new Date())
    throw new ValidationError("OFFER_EXPIRY_PAST", "Offer expiry must be in the future.");
  try {
    const offer = await db.$transaction(async (tx) => {
      const created = await tx.jobOffer.create({
        data: {
          organizationId: ctx.organizationId, applicationId: app.id,
          jobId: app.job!.id, status: "draft", currentRevision: 1,
          createdById: ctx.userId,
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        },
      });
      await tx.offerRevision.create({
        data: {
          offerId: created.id, revisionNumber: 1,
          title: cleanText(body.title, 200), employmentType: body.employmentType,
          location: cleanText(body.location, 200),
          compensationAmount: body.compensationAmount,
          currency: body.currency.toUpperCase(),
          compensationPeriod: body.compensationPeriod,
          startDate: body.startDate ? new Date(body.startDate) : null,
          terms: cleanText(body.terms, 10000), createdById: ctx.userId,
        },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.create", entityType: "offer", entityId: created.id, metadata: { jobId: app.job!.id } });
      return created;
    });
    const full = await loadOrgOffer(ctx.organizationId, offer.id);
    res.status(201).json({ item: offerDto(full!) });
  } catch (err) {
    if (isUniqueViolation(err))
      throw new ConflictError("ACTIVE_OFFER_EXISTS", "An active offer already exists for this candidate.");
    throw err;
  }
}));

router.get("/api/v1/organizations/:id/offers", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (ctx.role === "interviewer" || ctx.role === "viewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Offers are not visible to interviewer/viewer roles.");
  const q = parse(z.object({
    jobId: z.string().max(200).optional(), status: z.string().max(40).optional(),
  }), req.query);
  const ids = await visibleJobIds(ctx);
  const rows = await db.jobOffer.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(q.jobId ? { jobId: q.jobId } : ids ? { jobId: { in: ids } } : {}),
      ...(q.status ? { status: q.status } : {}),
    },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
    orderBy: { updatedAt: "desc" }, take: 100,
  });
  const items = [];
  for (const row of rows) items.push(offerDto(await expireOfferIfNeeded(row)));
  res.json({ items });
}));
router.get("/api/v1/organizations/:id/jobs/:jobId/offers", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  if (ctx.role === "interviewer" || ctx.role === "viewer")
    throw new ForbiddenError("PERMISSION_DENIED", "Offers are not visible to interviewer/viewer roles.");
  await requireJobScope(ctx, String(req.params.jobId), "candidates.review");
  const rows = await db.jobOffer.findMany({
    where: { organizationId: ctx.organizationId, jobId: String(req.params.jobId) },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
    orderBy: { updatedAt: "desc" }, take: 100,
  });
  const items = [];
  for (const row of rows) items.push(offerDto(await expireOfferIfNeeded(row)));
  res.json({ items });
}));
router.get("/api/v1/organizations/:id/offers/:offerId", requireAuth, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  let offer = await loadOrgOffer(ctx.organizationId, String(req.params.offerId));
  if (!offer) throw new NotFoundError("OFFER_NOT_FOUND", "Offer not found.");
  await requireOfferScope(ctx, offer, "candidates.review");
  offer = await expireOfferIfNeeded(offer);
  res.json({ item: offerDto(offer) });
}));

// Edit = new revision. Editing an approved/sent offer returns it to draft
// and requires re-approval + re-send; the sent revision stays immutable.
router.patch("/api/v1/organizations/:id/offers/:offerId", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(offerBody.partial(), req.body);
  let offer = await loadOrgOffer(ctx.organizationId, String(req.params.offerId));
  if (!offer) throw new NotFoundError("OFFER_NOT_FOUND", "Offer not found.");
  await requireOfferScope(ctx, offer, "offers.create");
  offer = await expireOfferIfNeeded(offer);
  if (["accepted", "declined", "withdrawn", "expired"].includes(offer.status))
    throw new ConflictError("OFFER_CLOSED", "This offer is closed; create a new offer instead.");
  const current = offer.revisions.find((r) => r.revisionNumber === offer!.currentRevision)!;
  const nextRevision = offer.currentRevision + 1;
  await db.$transaction(async (tx) => {
    await tx.offerRevision.updateMany({
      where: { offerId: offer!.id, revisionNumber: offer!.currentRevision, status: "current" },
      data: { status: "superseded" },
    });
    await tx.offerRevision.create({
      data: {
        offerId: offer!.id, revisionNumber: nextRevision,
        title: body.title ? cleanText(body.title, 200) : current.title,
        employmentType: body.employmentType ?? current.employmentType,
        location: body.location !== undefined ? cleanText(body.location, 200) : current.location,
        compensationAmount: body.compensationAmount ?? current.compensationAmount,
        currency: (body.currency ?? current.currency).toUpperCase(),
        compensationPeriod: body.compensationPeriod ?? current.compensationPeriod,
        startDate: body.startDate !== undefined ? (body.startDate ? new Date(body.startDate) : null) : current.startDate,
        terms: body.terms !== undefined ? cleanText(body.terms, 10000) : current.terms,
        createdById: ctx.userId,
      },
    });
    await tx.jobOffer.update({
      where: { id: offer!.id },
      data: {
        status: "draft", currentRevision: nextRevision,
        approvedById: null, approvedAt: null, sentAt: null,
        ...(body.expiresAt !== undefined
          ? { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }
          : {}),
        version: { increment: 1 },
      },
    });
    await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.revise", entityType: "offer", entityId: offer!.id, metadata: { jobId: offer!.jobId, revision: nextRevision } });
  });
  const full = await loadOrgOffer(ctx.organizationId, offer.id);
  res.json({ item: offerDto(full!) });
}));

router.post("/api/v1/organizations/:id/offers/:offerId/action", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  const body = parse(z.object({
    action: z.enum(["submit_approval", "approve", "send", "withdraw"]),
    confirm: z.boolean().optional(),
  }), req.body);
  let offer = await loadOrgOffer(ctx.organizationId, String(req.params.offerId));
  if (!offer) throw new NotFoundError("OFFER_NOT_FOUND", "Offer not found.");
  offer = await expireOfferIfNeeded(offer);

  if (body.action === "submit_approval") {
    await requireOfferScope(ctx, offer, "offers.create");
    if (offer.status !== "draft")
      throw new ConflictError("OFFER_NOT_DRAFT", "Only draft offers can be submitted for approval.");
    await db.$transaction(async (tx) => {
      await tx.jobOffer.update({
        where: { id: offer!.id },
        data: { status: "pending_approval", version: { increment: 1 } },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.submit_approval", entityType: "offer", entityId: offer!.id, metadata: { jobId: offer!.jobId } });
      await notifyTeamTx(tx, {
        organizationId: ctx.organizationId, jobId: offer!.jobId,
        type: "offer_pending_approval", text: "An offer is pending approval.",
        href: `/hire/applications/${offer!.applicationId}`,
        dedupeBase: `offer:${offer!.id}:pending:${offer!.currentRevision}`,
        excludeUserId: ctx.userId,
      });
    });
  } else if (body.action === "approve") {
    await requireOfferScope(ctx, offer, "offers.approve");
    if (offer.status !== "pending_approval")
      throw new ConflictError("OFFER_NOT_PENDING", "Only pending-approval offers can be approved.");
    let selfApprovedSolo = false;
    if (offer.createdById === ctx.userId) {
      const otherApprovers = await db.organizationMember.count({
        where: {
          organizationId: ctx.organizationId, status: "active",
          role: { in: ["owner", "admin", "hiring_manager"] },
          userId: { not: ctx.userId },
        },
      });
      if (otherApprovers > 0 || ctx.role !== "owner")
        throw new ForbiddenError("OFFER_SELF_APPROVAL", "The offer creator cannot approve it; another owner/admin/hiring manager must approve.");
      selfApprovedSolo = true;
    }
    await db.$transaction(async (tx) => {
      await tx.jobOffer.update({
        where: { id: offer!.id },
        data: {
          status: "approved", approvedById: ctx.userId,
          approvedAt: new Date(), version: { increment: 1 },
        },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.approve", entityType: "offer", entityId: offer!.id, metadata: { jobId: offer!.jobId, selfApprovedSolo } });
    });
  } else if (body.action === "send") {
    await requireOfferScope(ctx, offer, "offers.create");
    if (body.confirm !== true)
      throw new ValidationError("CONFIRMATION_REQUIRED", "Sending an offer needs explicit confirmation.");
    if (offer.status !== "approved")
      throw new ConflictError("OFFER_NOT_APPROVED", "Only approved offers can be sent.");
    if (["HIRED", "REJECTED", "WITHDRAWN"].includes(offer.application.status))
      throw new ConflictError("APPLICATION_CLOSED", "This application is closed.");
    await db.$transaction(async (tx) => {
      await tx.jobOffer.update({
        where: { id: offer!.id },
        data: { status: "sent", sentAt: new Date(), version: { increment: 1 } },
      });
      await tx.offerRevision.updateMany({
        where: { offerId: offer!.id, revisionNumber: offer!.currentRevision },
        data: { status: "sent" },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.send", entityType: "offer", entityId: offer!.id, metadata: { jobId: offer!.jobId, revision: offer!.currentRevision } });
      await notifyTx(tx, {
        userId: offer!.application.candidateId, type: "offer_received",
        text: `You received an offer for ${offer!.application.job?.title ?? "a role"}.`,
        href: "/applications",
        dedupeKey: `offer:${offer!.id}:sent:${offer!.currentRevision}:notify`,
      });
    });
    // Move pipeline to Offer stage (gated by the sent offer record above).
    await moveApplicationStage({
      ctx, applicationId: offer.applicationId, toStageKey: "offer",
      gateBypass: "offer",
    }).catch((err) => {
      if (err instanceof ConflictError && err.code === "INVALID_STAGE_TRANSITION") return;
      throw err;
    });
  } else {
    await requireOfferScope(ctx, offer, "offers.create");
    if (body.confirm !== true)
      throw new ValidationError("CONFIRMATION_REQUIRED", "Withdrawing an offer needs explicit confirmation.");
    if (["accepted", "declined", "withdrawn", "expired"].includes(offer.status))
      throw new ConflictError("OFFER_CLOSED", "This offer is already closed.");
    const wasSent = offer.status === "sent";
    await db.$transaction(async (tx) => {
      await tx.jobOffer.update({
        where: { id: offer!.id },
        data: { status: "withdrawn", withdrawnAt: new Date(), version: { increment: 1 } },
      });
      await auditTx(tx, { organizationId: ctx.organizationId, actorId: ctx.userId, action: "offer.withdraw", entityType: "offer", entityId: offer!.id, metadata: { jobId: offer!.jobId } });
      if (wasSent)
        await notifyTx(tx, {
          userId: offer!.application.candidateId, type: "offer_withdrawn",
          text: "An offer was withdrawn by the organization.",
          href: "/applications", dedupeKey: `offer:${offer!.id}:withdrawn:notify`,
        });
    });
    if (wasSent && offer.application.status === "OFFERED") {
      await moveApplicationStage({
        ctx, applicationId: offer.applicationId, toStageKey: "hr_interview",
      }).catch(() => undefined);
    }
  }
  const full = await loadOrgOffer(ctx.organizationId, offer.id);
  res.json({ item: offerDto(full!) });
}));

// Confirm hiring: separate human action after candidate acceptance.
router.post("/api/v1/organizations/:id/applications/:applicationId/confirm-hiring", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ctx = await requireOrgContext(String(req.params.id), req.user!.id);
  requireOrgWritable(ctx);
  requirePermission(ctx, "hiring.confirm");
  const body = parse(z.object({
    confirm: z.boolean(),
    overrideVacancies: z.boolean().optional().default(false),
    candidateNote: z.string().max(2000).optional(),
  }), req.body);
  if (body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Confirming hiring needs explicit confirmation.");
  const app = await requireApplicationAccess(ctx, String(req.params.applicationId), "hiring.confirm");
  const accepted = await db.jobOffer.findFirst({
    where: { applicationId: app.id, status: "accepted" },
  });
  if (!accepted)
    throw new ConflictError("ACCEPTED_OFFER_REQUIRED", "Hiring can only be confirmed after the candidate accepts a sent offer.");
  const hiredCount = await db.jobApplication.count({
    where: { jobId: app.job!.id, status: "HIRED" },
  });
  if (hiredCount >= app.job!.positions && !body.overrideVacancies)
    throw new ConflictError("VACANCIES_FILLED", `All ${app.job!.positions} position(s) are filled. Owner/admin may override explicitly.`);
  if (body.overrideVacancies && !["owner", "admin"].includes(ctx.role))
    throw new ForbiddenError("VACANCY_OVERRIDE_DENIED", "Only owner/admin can override filled vacancies.");
  const item = await moveApplicationStage({
    ctx, applicationId: app.id, toStageKey: "hired",
    candidateNote: body.candidateNote, gateBypass: "hired",
  });
  await audit({
    organizationId: ctx.organizationId, actorId: ctx.userId,
    action: "hiring.confirm", entityType: "application", entityId: app.id,
    metadata: { jobId: app.job!.id, overrideVacancies: body.overrideVacancies },
  });
  res.json({ item });
}));

// ---------- Candidate offer + information-request sync (P22) ----------
router.get("/api/v1/me/offers", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.jobOffer.findMany({
    where: {
      application: { candidateId: req.user!.id },
      status: { in: ["sent", "accepted", "declined", "withdrawn", "expired"] },
    },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
    orderBy: { updatedAt: "desc" }, take: 50,
  });
  const items = [];
  for (const row of rows) items.push(offerDto(await expireOfferIfNeeded(row), { candidate: true }));
  res.json({ items });
}));
router.get("/api/v1/me/offers/:offerId", requireAuth, asyncHandler(async (req, res) => {
  const row = await db.jobOffer.findFirst({
    where: {
      id: String(req.params.offerId),
      application: { candidateId: req.user!.id },
      status: { in: ["sent", "accepted", "declined", "withdrawn", "expired"] },
    },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
  });
  if (!row) throw new NotFoundError("OFFER_NOT_FOUND", "Offer not found.");
  res.json({ item: offerDto(await expireOfferIfNeeded(row), { candidate: true }) });
}));
async function candidateOfferAction(req: { user?: { id: string } }, offerId: string, action: "accept" | "decline", reason?: string) {
  const row = await db.jobOffer.findFirst({
    where: { id: offerId, application: { candidateId: req.user!.id } },
    include: {
      revisions: { orderBy: { revisionNumber: "desc" } },
      application: {
        select: {
          id: true, fullName: true, candidateId: true, status: true,
          job: { select: { id: true, title: true, organization: { select: { name: true } } } },
        },
      },
    },
  });
  if (!row) throw new NotFoundError("OFFER_NOT_FOUND", "Offer not found.");
  const offer = await expireOfferIfNeeded(row);
  if (offer.status !== "sent")
    throw new ConflictError("OFFER_NOT_SENT", "This offer is not awaiting your response.");
  if (offer.application.status === "WITHDRAWN")
    throw new ConflictError("APPLICATION_WITHDRAWN", "You withdrew this application.");
  await db.$transaction(async (tx) => {
    const count = await tx.jobOffer.updateMany({
      where: { id: offer.id, status: "sent" },
      data: action === "accept"
        ? { status: "accepted", acceptedAt: new Date(), version: { increment: 1 } }
        : {
            status: "declined", declinedAt: new Date(),
            declineReason: reason ? cleanText(reason, 1000) : null,
            version: { increment: 1 },
          },
    });
    if (!count.count) throw new ConflictError("OFFER_NOT_SENT", "This offer is not awaiting your response.");
    await auditTx(tx, {
      organizationId: offer.organizationId, actorId: req.user!.id,
      action: action === "accept" ? "offer.accept" : "offer.decline",
      entityType: "offer", entityId: offer.id, metadata: { jobId: offer.jobId },
    });
    await notifyTeamTx(tx, {
      organizationId: offer.organizationId, jobId: offer.jobId,
      type: action === "accept" ? "offer_accepted" : "offer_declined",
      text: action === "accept"
        ? "A candidate accepted an offer. Confirm hiring to complete the process."
        : "A candidate declined an offer.",
      href: `/hire/applications/${offer.applicationId}`,
      dedupeBase: `offer:${offer.id}:${action}`,
    });
  });
  const full = await loadOrgOffer(offer.organizationId, offer.id);
  return offerDto(full!, { candidate: true });
}
router.post("/api/v1/me/offers/:offerId/accept", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ confirm: z.boolean() }), req.body);
  if (body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Accepting an offer needs explicit confirmation.");
  res.json({ item: await candidateOfferAction(req, String(req.params.offerId), "accept") });
}));
router.post("/api/v1/me/offers/:offerId/decline", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    confirm: z.boolean(), reason: z.string().max(1000).optional(),
  }), req.body);
  if (body.confirm !== true)
    throw new ValidationError("CONFIRMATION_REQUIRED", "Declining an offer needs explicit confirmation.");
  res.json({ item: await candidateOfferAction(req, String(req.params.offerId), "decline", body.reason) });
}));

router.get("/api/v1/me/information-requests", requireAuth, asyncHandler(async (req, res) => {
  const items = await db.applicationInformationRequest.findMany({
    where: { application: { candidateId: req.user!.id } },
    include: {
      application: {
        select: { id: true, job: { select: { title: true, organization: { select: { name: true } } } } },
      },
    },
    orderBy: { createdAt: "desc" }, take: 50,
  });
  res.json({ items });
}));
router.post("/api/v1/me/information-requests/:id/respond", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ response: z.string().min(1).max(5000) }), req.body);
  const request = await db.applicationInformationRequest.findFirst({
    where: { id: String(req.params.id), application: { candidateId: req.user!.id } },
    include: { application: { select: { id: true, jobId: true } } },
  });
  if (!request) throw new NotFoundError("INFORMATION_REQUEST_NOT_FOUND", "Information request not found.");
  if (request.status !== "pending")
    throw new ConflictError("INFORMATION_REQUEST_CLOSED", "This request was already answered or closed.");
  const item = await db.$transaction(async (tx) => {
    const row = await tx.applicationInformationRequest.update({
      where: { id: request.id },
      data: { status: "responded", response: cleanText(body.response, 5000), respondedAt: new Date() },
    });
    await auditTx(tx, { organizationId: request.organizationId, actorId: req.user!.id, action: "candidate.information_respond", entityType: "application", entityId: request.applicationId });
    if (request.application.jobId)
      await notifyTeamTx(tx, {
        organizationId: request.organizationId, jobId: request.application.jobId,
        type: "information_responded",
        text: "A candidate responded to an information request.",
        href: `/hire/applications/${request.applicationId}`,
        dedupeBase: `info:${request.id}:responded`,
      });
    return row;
  });
  res.json({ item });
}));
