// B11 Policy management: technical versioning/acceptance only. Seeded
// documents are DRAFTS pending legal review — nothing here claims legal
// compliance, approval, company details or certification. Publishing
// needs the explicit admin.policies.publish permission (Authorized for
// Super/Admin) plus MFA + recent auth, and is audited. Published
// versions are immutable; effectiveness is separate from publication.
import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { sendTransactionalEmail } from "../../lib/auth.js";
import { emailConfigured } from "../../config/env.js";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { parse } from "../admin/shared.js";
import { audit, maskIp } from "../audit/core.js";
import {
  actorOf, assertHighRisk, hasPermission, requirePermission, withAdminActor,
  type Permission,
} from "../authorization/core.js";
import {
  COOKIE_INVENTORY, blocksSchema, blocksToText, compareBlocks, iso, safeText, slugSchema,
} from "../help/core.js";
import { notifyTx } from "../jobs/core.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];

type PolicyVersionRow = Awaited<ReturnType<typeof db.policyVersion.findFirstOrThrow>>;
function effectiveAtOf(v: PolicyVersionRow): Date | null {
  return v.effectiveAt ?? v.publishedAt;
}
function publicVersionDto(v: PolicyVersionRow, withBody = false) {
  const eff = effectiveAtOf(v);
  return {
    versionNumber: v.versionNumber, versionLabel: v.versionLabel,
    title: v.title, summary: v.summary, changeSummary: v.changeSummary,
    materialChange: v.materialChange,
    publishedAt: iso(v.publishedAt), effectiveAt: iso(eff),
    state: eff && eff > new Date() ? "upcoming" : "effective",
    ...(withBody ? { body: v.body } : {}),
  };
}
async function currentEffective(policyId: string) {
  return db.policyVersion.findFirst({
    where: {
      policyId, status: "PUBLISHED",
      OR: [
        { effectiveAt: { lte: new Date() } },
        { effectiveAt: null, publishedAt: { lte: new Date() } },
      ],
    },
    orderBy: { versionNumber: "desc" },
  });
}
async function upcomingVersion(policyId: string) {
  return db.policyVersion.findFirst({
    where: { policyId, status: "PUBLISHED", effectiveAt: { gt: new Date() } },
    orderBy: { versionNumber: "desc" },
  });
}

// ---------- Public policies ----------
router.get("/api/v1/policies", optionalAuth, asyncHandler(async (req, res) => {
  if (!req.user) res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  const policies = await db.policyDocument.findMany({
    where: { status: "PUBLISHED" }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  const items = [];
  for (const p of policies) {
    const current = await currentEffective(p.id);
    if (!current) continue; // published but nothing effective yet: not public-current
    items.push({
      key: p.key, slug: p.slug, title: current.title, category: p.category,
      summary: current.summary, acceptanceKind: p.acceptanceKind,
      requiresAcceptance: p.requiresAcceptance,
      currentVersion: publicVersionDto(current),
    });
  }
  res.json({
    items,
    note: "Only currently effective published versions are listed. Drafts are never public.",
  });
}));

router.get("/api/v1/policies/acceptances/mine", requireAuth, asyncHandler(async (req, res) => {
  const rows = await db.policyAcceptance.findMany({
    where: { userId: req.user!.id }, orderBy: { acceptedAt: "desc" }, take: 100,
    include: { policyVersion: { include: { policy: { select: { slug: true, title: true, key: true } } } } },
  });
  // Outstanding = requiresAcceptance policies whose current version is unaccepted.
  const required = await db.policyDocument.findMany({
    where: { status: "PUBLISHED", requiresAcceptance: true },
  });
  const outstanding = [];
  for (const p of required) {
    const current = await currentEffective(p.id);
    if (!current) continue;
    const accepted = rows.some((r) => r.policyVersionId === current.id);
    if (!accepted) outstanding.push({
      slug: p.slug, title: current.title, versionNumber: current.versionNumber,
      versionLabel: current.versionLabel, effectiveAt: iso(effectiveAtOf(current)),
    });
  }
  res.json({
    items: rows.map((r) => ({
      policy: r.policyVersion.policy, versionNumber: r.policyVersion.versionNumber,
      versionLabel: r.policyVersion.versionLabel, acceptedAt: iso(r.acceptedAt), method: r.method,
    })),
    outstanding,
  });
}));

router.get("/api/v1/policies/:slug", optionalAuth, asyncHandler(async (req, res) => {
  if (!req.user) res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  const policy = await db.policyDocument.findUnique({ where: { slug: String(req.params.slug) } });
  if (!policy || policy.status !== "PUBLISHED")
    throw new NotFoundError("POLICY_NOT_FOUND", "Policy not found.");
  const [current, upcoming, history] = await Promise.all([
    currentEffective(policy.id),
    upcomingVersion(policy.id),
    db.policyVersion.findMany({
      where: { policyId: policy.id, status: { in: ["PUBLISHED", "SUPERSEDED"] } },
      orderBy: { versionNumber: "desc" }, take: 50,
    }),
  ]);
  if (!current && !upcoming) throw new NotFoundError("POLICY_NOT_FOUND", "Policy not found.");
  let myAcceptance = null;
  if (req.user && current) {
    const acc = await db.policyAcceptance.findUnique({
      where: { policyVersionId_userId: { policyVersionId: current.id, userId: req.user.id } },
    });
    myAcceptance = acc ? { acceptedAt: iso(acc.acceptedAt), versionNumber: current.versionNumber } : null;
  }
  res.json({
    item: {
      key: policy.key, slug: policy.slug, title: policy.title, category: policy.category,
      acceptanceKind: policy.acceptanceKind, requiresAcceptance: policy.requiresAcceptance,
      legalReviewStatus: policy.legalReviewStatus,
      current: current ? publicVersionDto(current, true) : null,
      upcoming: upcoming ? publicVersionDto(upcoming, true) : null,
      history: history.map((v) => publicVersionDto(v)),
      myAcceptance,
    },
  });
}));

router.get("/api/v1/policies/:slug/versions/:versionNumber", optionalAuth, asyncHandler(async (req, res) => {
  const policy = await db.policyDocument.findUnique({ where: { slug: String(req.params.slug) } });
  if (!policy || policy.status !== "PUBLISHED")
    throw new NotFoundError("POLICY_NOT_FOUND", "Policy not found.");
  const version = await db.policyVersion.findFirst({
    where: {
      policyId: policy.id,
      versionNumber: Number(req.params.versionNumber),
      status: { in: ["PUBLISHED", "SUPERSEDED"] },
    },
  });
  if (!version) throw new NotFoundError("VERSION_NOT_FOUND", "Policy version not found.");
  res.json({
    item: {
      key: policy.key, slug: policy.slug,
      ...publicVersionDto(version, true),
      historical: version.status === "SUPERSEDED",
    },
  });
}));

// ---------- Acceptance (explicit, exact version, idempotent) ----------
router.post("/api/v1/policies/:slug/accept", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    versionNumber: z.number().int().min(1),
    explicit: z.literal(true),
  }).strict(), req.body);
  const policy = await db.policyDocument.findUnique({ where: { slug: String(req.params.slug) } });
  if (!policy || policy.status !== "PUBLISHED")
    throw new NotFoundError("POLICY_NOT_FOUND", "Policy not found.");
  if (policy.acceptanceKind === "optional" || policy.acceptanceKind === "none")
    throw new ValidationError("ACCEPTANCE_NOT_APPLICABLE", "This document does not use acceptance; optional consents are managed separately and never bundled.");
  const version = await db.policyVersion.findFirst({
    where: { policyId: policy.id, versionNumber: body.versionNumber, status: "PUBLISHED" },
  });
  if (!version)
    throw new NotFoundError("VERSION_NOT_FOUND", "Only a published version can be accepted.");
  const existing = await db.policyAcceptance.findUnique({
    where: { policyVersionId_userId: { policyVersionId: version.id, userId: req.user!.id } },
  });
  if (existing) {
    res.json({
      item: { slug: policy.slug, versionNumber: version.versionNumber, acceptedAt: iso(existing.acceptedAt) },
      duplicate: true,
    });
    return;
  }
  const acceptance = await db.policyAcceptance.create({
    data: {
      policyVersionId: version.id, userId: req.user!.id, method: "explicit",
      ipMasked: maskIp(req.ip),
      userAgent: String(req.headers["user-agent"] ?? "").slice(0, 200) || null,
    },
  });
  res.status(201).json({
    item: { slug: policy.slug, versionNumber: version.versionNumber, acceptedAt: iso(acceptance.acceptedAt) },
    note: "Acceptance covers exactly this version. It does not waive privacy rights, recovery or appeal routes.",
  });
}));

// ---------- Cookie / privacy preferences (B08 seam) ----------
router.get("/api/v1/privacy/cookies", optionalAuth, asyncHandler(async (req, res) => {
  const consent = req.user
    ? await db.cookieConsent.findUnique({ where: { userId: req.user.id } })
    : null;
  res.json({
    item: {
      inventory: COOKIE_INVENTORY,
      preferences: consent
        ? {
            necessary: true, functional: consent.functional,
            analytics: consent.analytics, marketing: consent.marketing,
            updatedAt: iso(consent.updatedAt), source: "account",
          }
        : {
            necessary: true, functional: false, analytics: false, marketing: false,
            updatedAt: null, source: req.user ? "default (not yet chosen)" : "guest default; stored on this device only if you choose",
          },
      note: "Optional categories default off and nothing non-essential loads before consent. No analytics/marketing trackers are implemented today.",
    },
  });
}));

router.put("/api/v1/privacy/cookies", requireAuth, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    functional: z.boolean(), analytics: z.boolean(), marketing: z.boolean(),
  }).strict(), req.body);
  const row = await db.cookieConsent.upsert({
    where: { userId: req.user!.id },
    update: { ...body, version: { increment: 1 } },
    create: { userId: req.user!.id, ...body },
  });
  res.json({
    item: {
      necessary: true, functional: row.functional, analytics: row.analytics,
      marketing: row.marketing, updatedAt: iso(row.updatedAt),
    },
  });
}));

// ---------- Admin policy management ----------
const policyDraftBody = z.object({
  title: safeText(300).min(3),
  summary: safeText(1000).default(""),
  body: blocksSchema.default([]),
  changeSummary: safeText(1000).default(""),
  versionLabel: z.string().max(40).regex(/^[0-9A-Za-z][0-9A-Za-z.-]*$/).optional(),
}).strict();

async function adminPolicy(id: string) {
  const policy = await db.policyDocument.findUnique({
    where: { id },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        include: {
          author: { select: { name: true } }, publishedBy: { select: { name: true } },
          _count: { select: { acceptances: true } },
        },
      },
    },
  });
  if (!policy) throw new NotFoundError("POLICY_NOT_FOUND", "Policy not found.");
  return policy;
}
function adminPolicyDto(p: Awaited<ReturnType<typeof adminPolicy>>) {
  return {
    id: p.id, key: p.key, slug: p.slug, title: p.title, category: p.category,
    status: p.status, acceptanceKind: p.acceptanceKind,
    requiresAcceptance: p.requiresAcceptance, legalReviewStatus: p.legalReviewStatus,
    sortOrder: p.sortOrder, currentVersionNumber: p.currentVersionNumber,
    versions: p.versions.map((v) => ({
      ...publicVersionDto(v), status: v.status,
      author: v.author?.name ?? null, publishedBy: v.publishedBy?.name ?? null,
      acceptances: v._count.acceptances,
      createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt),
    })),
    draft: p.versions.find((v) => ["DRAFT", "IN_REVIEW"].includes(v.status))
      ? {
          ...publicVersionDto(p.versions.find((v) => ["DRAFT", "IN_REVIEW"].includes(v.status))!, true),
          status: p.versions.find((v) => ["DRAFT", "IN_REVIEW"].includes(v.status))!.status,
        }
      : null,
  };
}

router.get(`${A}/policies`, ...guard("admin.policies.read"), asyncHandler(async (_req, res) => {
  const policies = await db.policyDocument.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
  });
  res.json({
    items: policies.map((p) => ({
      id: p.id, key: p.key, slug: p.slug, title: p.title, category: p.category,
      status: p.status, acceptanceKind: p.acceptanceKind,
      requiresAcceptance: p.requiresAcceptance, legalReviewStatus: p.legalReviewStatus,
      currentVersionNumber: p.currentVersionNumber,
      latestVersionStatus: p.versions[0]?.status ?? null,
    })),
    legalNote: "Technical management only. Documents are unreviewed drafts until legal review approves them; publishing here is not legal approval.",
  });
}));

router.post(`${A}/policies`, ...guard("admin.policies.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    key: slugSchema, slug: slugSchema.optional(), title: safeText(300).min(3),
    category: safeText(80).default("platform"),
    acceptanceKind: z.enum(["contractual", "privacy_notice", "optional", "none"]).default("none"),
    requiresAcceptance: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  }).strict(), req.body);
  try {
    const created = await db.$transaction(async (tx) => {
      const policy = await tx.policyDocument.create({
        data: { ...body, slug: body.slug ?? body.key },
      });
      await tx.policyVersion.create({
        data: {
          policyId: policy.id, versionNumber: 1, versionLabel: "0.1-draft",
          status: "DRAFT", title: body.title, authorId: actor.userId,
          changeSummary: "Initial draft (unreviewed)",
        },
      });
      await audit(tx, {
        actorId: actor.userId, actorRole: actor.roles[0] ?? null,
        action: "admin.policy.created", targetType: "policy_document", targetId: policy.id,
        after: { key: policy.key, status: "DRAFT" }, requestId: req.requestId, ip: req.ip,
      });
      return policy;
    });
    res.status(201).json({ item: adminPolicyDto(await adminPolicy(created.id)) });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError("POLICY_KEY_TAKEN", "That policy key or slug is already in use.");
    throw err;
  }
}));

router.get(`${A}/policies/:id`, ...guard("admin.policies.read"), asyncHandler(async (req, res) => {
  res.json({ item: adminPolicyDto(await adminPolicy(String(req.params.id))) });
}));

router.put(`${A}/policies/:id/draft`, ...guard("admin.policies.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(policyDraftBody.extend({
    legalReviewStatus: z.enum(["unreviewed", "in_review", "approved"]).optional(),
    acceptanceKind: z.enum(["contractual", "privacy_notice", "optional", "none"]).optional(),
    requiresAcceptance: z.boolean().optional(),
  }).strict(), req.body);
  const policy = await adminPolicy(String(req.params.id));
  if (body.legalReviewStatus === "approved" && !hasPermission(actor, "admin.policies.publish"))
    throw new ForbiddenError("LEGAL_STATUS_FORBIDDEN", "Marking a policy legally approved needs the explicit publish permission and recorded legal review.");
  const draft = policy.versions.find((v) => ["DRAFT", "IN_REVIEW"].includes(v.status));
  const bodyText = blocksToText(body.body);
  const saved = await db.$transaction(async (tx) => {
    const row = draft
      ? await tx.policyVersion.update({
          where: { id: draft.id },
          data: {
            title: body.title, summary: body.summary, body: body.body as Prisma.InputJsonValue,
            bodyText, changeSummary: body.changeSummary,
            ...(body.versionLabel ? { versionLabel: body.versionLabel } : {}),
            authorId: actor.userId,
          },
        })
      : await tx.policyVersion.create({
          data: {
            policyId: policy.id,
            versionNumber: (policy.versions[0]?.versionNumber ?? 0) + 1,
            versionLabel: body.versionLabel ?? `${(policy.versions[0]?.versionNumber ?? 0) + 1}.0-draft`,
            status: "DRAFT", title: body.title, summary: body.summary,
            body: body.body as Prisma.InputJsonValue, bodyText,
            changeSummary: body.changeSummary, authorId: actor.userId,
          },
        });
    await tx.policyDocument.update({
      where: { id: policy.id },
      data: {
        title: body.title,
        ...(body.legalReviewStatus ? { legalReviewStatus: body.legalReviewStatus } : {}),
        ...(body.acceptanceKind ? { acceptanceKind: body.acceptanceKind } : {}),
        ...(body.requiresAcceptance !== undefined ? { requiresAcceptance: body.requiresAcceptance } : {}),
        version: { increment: 1 },
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.policy.draft_saved", targetType: "policy_document", targetId: policy.id,
      after: { draftVersion: row.versionNumber }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { ...publicVersionDto(saved, true), status: saved.status } });
}));

router.post(`${A}/policies/:id/submit-review`, ...guard("admin.policies.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const policy = await adminPolicy(String(req.params.id));
  const draft = policy.versions.find((v) => v.status === "DRAFT");
  if (!draft) throw new ConflictError("NO_DRAFT", "There is no draft to submit for review.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.policyVersion.update({
      where: { id: draft.id }, data: { status: "IN_REVIEW" },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.policy.submitted_review", targetType: "policy_document", targetId: policy.id,
      after: { version: row.versionNumber }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { ...publicVersionDto(updated), status: updated.status } });
}));

router.post(`${A}/policies/:id/publish`, ...guard("admin.policies.publish"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    effectiveAt: z.string().datetime(),
    materialChange: z.boolean().default(false),
    notifyUsers: z.boolean().default(true),
    password: z.string().min(1).max(128).optional(),
  }).strict(), req.body);
  await assertHighRisk(req, body.password);
  const policy = await adminPolicy(String(req.params.id));
  const draft = policy.versions.find((v) => ["DRAFT", "IN_REVIEW"].includes(v.status));
  if (!draft) throw new ConflictError("NO_DRAFT", "There is no draft version to publish.");
  const effectiveAt = new Date(body.effectiveAt);
  const result = await db.$transaction(async (tx) => {
    // Supersede only versions already effective; future-effective published
    // versions stay published (scheduled), never silently replaced.
    const prior = await tx.policyVersion.findMany({
      where: { policyId: policy.id, status: "PUBLISHED" },
    });
    for (const v of prior) {
      const eff = v.effectiveAt ?? v.publishedAt;
      // Only an already-effective new version supersedes the current one;
      // a future-effective version is scheduled and must not silently
      // replace the version still in force.
      if (eff && eff <= effectiveAt && effectiveAt <= new Date()) {
        await tx.policyVersion.update({ where: { id: v.id }, data: { status: "SUPERSEDED" } });
      }
    }
    const version = await tx.policyVersion.update({
      where: { id: draft.id },
      data: {
        status: "PUBLISHED", publishedAt: new Date(), effectiveAt,
        materialChange: body.materialChange, publishedById: actor.userId,
      },
    });
    await tx.policyDocument.update({
      where: { id: policy.id },
      data: {
        status: "PUBLISHED",
        currentVersionNumber: Math.max(policy.currentVersionNumber, version.versionNumber),
        version: { increment: 1 },
      },
    });
    let notified = 0;
    let truncated = false;
    if (body.notifyUsers && body.materialChange) {
      const users = await tx.user.findMany({
        where: { isAnonymous: false, banned: false },
        select: { id: true }, take: 1001, orderBy: { createdAt: "asc" },
      });
      truncated = users.length > 1000;
      for (const u of users.slice(0, 1000)) {
        await notifyTx(tx, {
          userId: u.id, type: "product.policy",
          text: `${version.title} updated to version ${version.versionLabel}, effective ${effectiveAt.toISOString().slice(0, 10)}. ${version.summary}`.slice(0, 300),
          href: `/info/${policy.slug}`,
          dedupeKey: `policy-${policy.id}-v${version.versionNumber}-${u.id}`,
        });
        notified += 1;
      }
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.policy.published", targetType: "policy_document", targetId: policy.id,
      after: {
        version: version.versionNumber, effectiveAt: effectiveAt.toISOString(),
        materialChange: body.materialChange, notified, truncated,
        legalReviewStatus: policy.legalReviewStatus,
      },
      requestId: req.requestId, ip: req.ip,
    });
    return { version, notified, truncated };
  });
  // Email only when a provider is configured AND the user opted into
  // product email; confirmed sends are counted, never assumed.
  let emailConfirmed = 0;
  if (body.notifyUsers && body.materialChange && emailConfigured) {
    const recipients = await db.notificationPreference.findMany({
      where: { category: "product", email: true },
      include: { user: { select: { email: true, isAnonymous: false } } },
      take: 100,
    }).catch(() => []);
    for (const r of recipients) {
      const ok = await sendTransactionalEmail(
        r.user.email,
        `${result.version.title} updated (version ${result.version.versionLabel})`,
        `${result.version.summary}\nEffective ${effectiveAt.toISOString()}. Read it in Help & Policies.`,
      );
      if (ok) emailConfirmed += 1;
    }
  }
  res.json({
    item: publicVersionDto(result.version, true),
    notifications: {
      inAppRecipients: result.notified, truncatedAt1000: result.truncated,
      emailProviderConfigured: emailConfigured, emailConfirmed,
    },
    legalNote: policy.legalReviewStatus === "approved"
      ? "Legal review status recorded as approved by an authorized publisher."
      : `Published technically with legalReviewStatus=${policy.legalReviewStatus}; this is NOT legal approval.`,
  });
}));

router.post(`${A}/policies/:id/archive`, ...guard("admin.policies.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const policy = await adminPolicy(String(req.params.id));
  await db.$transaction(async (tx) => {
    await tx.policyDocument.update({
      where: { id: policy.id }, data: { status: "ARCHIVED", version: { increment: 1 } },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.policy.archived", targetType: "policy_document", targetId: policy.id,
      before: { status: policy.status }, after: { status: "ARCHIVED" },
      requestId: req.requestId, ip: req.ip,
    });
  });
  res.json({ item: adminPolicyDto(await adminPolicy(policy.id)) });
}));

router.get(`${A}/policies/:id/compare`, ...guard("admin.policies.read"), asyncHandler(async (req, res) => {
  const q = parse(z.object({
    from: z.coerce.number().int().min(1), to: z.coerce.number().int().min(1),
  }).passthrough(), req.query);
  const policy = await adminPolicy(String(req.params.id));
  const from = policy.versions.find((v) => v.versionNumber === q.from);
  const to = policy.versions.find((v) => v.versionNumber === q.to);
  if (!from || !to) throw new NotFoundError("VERSION_NOT_FOUND", "Policy version not found.");
  res.json({
    item: {
      from: publicVersionDto(from), to: publicVersionDto(to),
      titleChanged: from.title !== to.title, summaryChanged: from.summary !== to.summary,
      blocks: compareBlocks(from.body, to.body),
    },
  });
}));
