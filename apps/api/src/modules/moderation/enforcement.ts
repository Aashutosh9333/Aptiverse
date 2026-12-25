// B10 enforcement adapters: orchestrate domain state, never bypass it.
// Every effect records previousState so reversal restores exactly, and
// reversing one action never disturbs another. Suspension uses Better
// Auth's banned/banExpires fields + session revocation + socket drop;
// B08 voluntary deactivation/deletion is a separate lifecycle and is
// never touched here. Progress/applications are never deleted.
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors.js";
import { audit } from "../audit/core.js";
import { notify } from "../admin/shared.js";
import { invalidateBanCache } from "../../middleware/auth.js";
import type { EnforcementKind } from "./taxonomy.js";

type Tx = Prisma.TransactionClient;

export interface EnforcementTarget {
  userId?: string;
  organizationId?: string;
  jobId?: string;
  portfolioId?: string;
  resourceId?: string;
  projectId?: string;
  topicId?: string;
  pathId?: string;
}

export interface ApplyInput {
  kind: EnforcementKind;
  target: EnforcementTarget;
  reason: string;
  policyRef?: string;
  durationDays?: number;
  caseId?: string;
  decisionId?: string;
  appliedById: string;
  actorRole?: string | null;
  requestId?: string;
  ip?: string;
  idempotencyKey?: string;
}

const USER_KINDS = new Set([
  "WARNING", "RESTRICT_MESSAGING", "RESTRICT_CONTENT", "RESTRICT_PROFILE",
  "RESTRICT_JOB_POSTING", "SUSPEND_TEMP", "SUSPEND_PERMANENT",
]);

async function captureAndApply(tx: Tx, input: ApplyInput): Promise<Record<string, unknown>> {
  const t = input.target;
  switch (input.kind) {
    case "WARNING":
    case "RESTRICT_MESSAGING":
    case "RESTRICT_CONTENT":
    case "RESTRICT_JOB_POSTING":
      // Restriction rows themselves are the state; propagation checks read
      // active EnforcementAction rows (see activeRestrictions).
      if (!t.userId) throw new ValidationError("TARGET_REQUIRED", "A target user is required.");
      return {};
    case "RESTRICT_PROFILE": {
      if (!t.userId) throw new ValidationError("TARGET_REQUIRED", "A target user is required.");
      const profile = await tx.userProfile.findUnique({ where: { userId: t.userId } });
      const prev = { restricted: profile?.restricted ?? false, restrictionReason: profile?.restrictionReason ?? null, existed: Boolean(profile) };
      await tx.userProfile.upsert({
        where: { userId: t.userId },
        update: { restricted: true, restrictionReason: input.reason },
        create: { userId: t.userId, restricted: true, restrictionReason: input.reason },
      });
      return prev;
    }
    case "SUSPEND_TEMP":
    case "SUSPEND_PERMANENT": {
      if (!t.userId) throw new ValidationError("TARGET_REQUIRED", "A target user is required.");
      const user = await tx.user.findUnique({
        where: { id: t.userId },
        select: { banned: true, banReason: true, banExpires: true },
      });
      if (!user) throw new NotFoundError("USER_NOT_FOUND", "Target user not found.");
      const prev = {
        banned: user.banned,
        banReason: user.banReason,
        banExpires: user.banExpires?.toISOString() ?? null,
      };
      const expires = input.kind === "SUSPEND_TEMP"
        ? new Date(Date.now() + (input.durationDays ?? 7) * 86_400_000)
        : null;
      await tx.user.update({
        where: { id: t.userId },
        data: { banned: true, banReason: input.reason, banExpires: expires },
      });
      // Revoke sessions so suspension is immediate (appeal access re-login
      // is allowed to appeal endpoints only — see middleware/auth.ts).
      await tx.session.deleteMany({ where: { userId: t.userId } });
      return prev;
    }
    case "CONTENT_REMOVAL":
    case "CONTENT_RESTRICTION": {
      if (t.jobId) {
        const job = await tx.job.findUnique({ where: { id: t.jobId }, select: { status: true } });
        if (!job) throw new NotFoundError("JOB_NOT_FOUND", "Target job not found.");
        await tx.job.update({ where: { id: t.jobId }, data: { status: "PAUSED", version: { increment: 1 } } });
        await tx.jobStatusHistory.create({
          data: { jobId: t.jobId, fromStatus: job.status, toStatus: "PAUSED", actorId: input.appliedById, note: `Moderation ${input.kind}: ${input.reason}` },
        }).catch(() => {});
        return { status: job.status };
      }
      if (t.portfolioId) {
        const p = await tx.portfolio.findUnique({ where: { id: t.portfolioId }, select: { status: true, visibility: true } });
        if (!p) throw new NotFoundError("PORTFOLIO_NOT_FOUND", "Target portfolio not found.");
        await tx.portfolio.update({ where: { id: t.portfolioId }, data: { visibility: "private" } });
        return { status: p.status, visibility: p.visibility };
      }
      if (t.resourceId) {
        const r = await tx.resource.findUnique({ where: { id: t.resourceId }, select: { visibility: true, status: true } });
        if (!r) throw new NotFoundError("RESOURCE_NOT_FOUND", "Target resource not found.");
        await tx.resource.update({ where: { id: t.resourceId }, data: { visibility: "curriculum" } });
        return { visibility: r.visibility, status: r.status };
      }
      if (t.projectId) {
        const p = await tx.project.findUnique({ where: { id: t.projectId }, select: { visibility: true, status: true } });
        if (!p) throw new NotFoundError("PROJECT_NOT_FOUND", "Target project not found.");
        await tx.project.update({ where: { id: t.projectId }, data: { visibility: "private" } });
        return { visibility: p.visibility, status: p.status };
      }
      if (t.topicId) {
        const topic = await tx.topic.findUnique({ where: { id: t.topicId }, select: { status: true, editorialStatus: true } });
        if (!topic) throw new NotFoundError("TOPIC_NOT_FOUND", "Target lesson not found.");
        await tx.topic.update({ where: { id: t.topicId }, data: { status: "draft", editorialStatus: "ARCHIVED" } });
        return { status: topic.status, editorialStatus: topic.editorialStatus };
      }
      if (t.pathId) {
        const path = await tx.learningPath.findUnique({ where: { id: t.pathId }, select: { status: true, editorialStatus: true } });
        if (!path) throw new NotFoundError("PATH_NOT_FOUND", "Target path not found.");
        await tx.learningPath.update({ where: { id: t.pathId }, data: { status: "draft", editorialStatus: "ARCHIVED" } });
        return { status: path.status, editorialStatus: path.editorialStatus };
      }
      if (t.userId) {
        // Profile-content removal for a user target = profile restriction.
        return captureAndApply(tx, { ...input, kind: "RESTRICT_PROFILE" });
      }
      throw new ValidationError("TARGET_REQUIRED", "A content target is required.");
    }
    case "ORG_RESTRICTION": {
      if (!t.organizationId) throw new ValidationError("TARGET_REQUIRED", "A target organization is required.");
      const org = await tx.organization.findUnique({ where: { id: t.organizationId }, select: { status: true } });
      if (!org) throw new NotFoundError("ORG_NOT_FOUND", "Target organization not found.");
      await tx.organization.update({ where: { id: t.organizationId }, data: { status: "suspended", version: { increment: 1 } } });
      return { status: org.status };
    }
    default:
      throw new ValidationError("INVALID_KIND", `Unknown enforcement kind ${input.kind}.`);
  }
}

async function restore(tx: Tx, action: {
  kind: string;
  targetUserId: string | null;
  targetOrganizationId: string | null;
  targetJobId: string | null;
  targetPortfolioId: string | null;
  targetResourceId: string | null;
  targetProjectId: string | null;
  targetTopicId: string | null;
  targetPathId: string | null;
  previousState: unknown;
}): Promise<void> {
  const prev = (action.previousState ?? {}) as Record<string, unknown>;
  switch (action.kind) {
    case "RESTRICT_PROFILE":
    case "CONTENT_REMOVAL":
    case "CONTENT_RESTRICTION": {
      if (action.targetJobId && prev.status) {
        await tx.job.update({ where: { id: action.targetJobId }, data: { status: String(prev.status), version: { increment: 1 } } });
        return;
      }
      if (action.targetPortfolioId && prev.visibility) {
        await tx.portfolio.update({ where: { id: action.targetPortfolioId }, data: { visibility: String(prev.visibility) } });
        return;
      }
      if (action.targetResourceId && prev.visibility) {
        await tx.resource.update({ where: { id: action.targetResourceId }, data: { visibility: String(prev.visibility) } });
        return;
      }
      if (action.targetProjectId && prev.visibility) {
        await tx.project.update({ where: { id: action.targetProjectId }, data: { visibility: String(prev.visibility) } });
        return;
      }
      if (action.targetTopicId && prev.status) {
        await tx.topic.update({ where: { id: action.targetTopicId }, data: { status: String(prev.status), editorialStatus: String(prev.editorialStatus ?? "PUBLISHED") } });
        return;
      }
      if (action.targetPathId && prev.status) {
        await tx.learningPath.update({ where: { id: action.targetPathId }, data: { status: String(prev.status), editorialStatus: String(prev.editorialStatus ?? "PUBLISHED") } });
        return;
      }
      if (action.targetUserId) {
        // Only un-restrict if no other active profile restriction remains.
        const others = await tx.enforcementAction.count({
          where: {
            targetUserId: action.targetUserId, status: "active",
            kind: { in: ["RESTRICT_PROFILE", "CONTENT_REMOVAL", "CONTENT_RESTRICTION"] },
          },
        });
        if (others === 0) {
          await tx.userProfile.updateMany({
            where: { userId: action.targetUserId },
            data: { restricted: Boolean(prev.restricted), restrictionReason: (prev.restrictionReason as string | null) ?? null },
          });
        }
      }
      return;
    }
    case "SUSPEND_TEMP":
    case "SUSPEND_PERMANENT": {
      if (!action.targetUserId) return;
      const others = await tx.enforcementAction.count({
        where: {
          targetUserId: action.targetUserId, status: "active",
          kind: { in: ["SUSPEND_TEMP", "SUSPEND_PERMANENT"] },
        },
      });
      if (others === 0) {
        await tx.user.update({
          where: { id: action.targetUserId },
          data: {
            banned: Boolean(prev.banned),
            banReason: (prev.banReason as string | null) ?? null,
            banExpires: prev.banExpires ? new Date(String(prev.banExpires)) : null,
          },
        });
      }
      return;
    }
    case "ORG_RESTRICTION": {
      if (!action.targetOrganizationId) return;
      const others = await tx.enforcementAction.count({
        where: { targetOrganizationId: action.targetOrganizationId, status: "active", kind: "ORG_RESTRICTION" },
      });
      if (others === 0 && prev.status) {
        await tx.organization.update({
          where: { id: action.targetOrganizationId },
          data: { status: String(prev.status), version: { increment: 1 } },
        });
      }
      return;
    }
    default:
      // WARNING / RESTRICT_* row-state kinds: status change is the restore.
      return;
  }
}

export async function applyEnforcement(tx: Tx, input: ApplyInput) {
  if (input.idempotencyKey) {
    const existing = await tx.enforcementAction.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing) return { action: existing, idempotent: true };
  }
  if (USER_KINDS.has(input.kind) && !input.target.userId) {
    throw new ValidationError("TARGET_REQUIRED", "A target user is required.");
  }
  if (input.kind === "SUSPEND_TEMP" && (!input.durationDays || input.durationDays < 1 || input.durationDays > 365)) {
    throw new ValidationError("DURATION_REQUIRED", "Temporary suspension needs durationDays 1–365.");
  }
  const previousState = await captureAndApply(tx, input);
  const expiresAt = input.durationDays
    ? new Date(Date.now() + input.durationDays * 86_400_000)
    : null;
  const action = await tx.enforcementAction.create({
    data: {
      caseId: input.caseId ?? null,
      decisionId: input.decisionId ?? null,
      kind: input.kind,
      status: "active",
      targetUserId: input.target.userId ?? null,
      targetOrganizationId: input.target.organizationId ?? null,
      targetJobId: input.target.jobId ?? null,
      targetPortfolioId: input.target.portfolioId ?? null,
      targetResourceId: input.target.resourceId ?? null,
      targetProjectId: input.target.projectId ?? null,
      targetTopicId: input.target.topicId ?? null,
      targetPathId: input.target.pathId ?? null,
      reason: input.reason,
      policyRef: input.policyRef ?? null,
      expiresAt: input.kind === "SUSPEND_PERMANENT" ? null : expiresAt,
      appliedById: input.appliedById,
      previousState: previousState as Prisma.InputJsonValue,
      idempotencyKey: input.idempotencyKey ?? null,
    },
  });
  await audit(tx, {
    actorId: input.appliedById,
    actorRole: input.actorRole ?? null,
    action: `admin.enforcement.${input.kind.toLowerCase()}`,
    targetType: "enforcement",
    targetId: action.id,
    reason: input.reason,
    after: { kind: input.kind, expiresAt: action.expiresAt, caseId: input.caseId ?? null },
    requestId: input.requestId,
    ip: input.ip,
  });
  if (input.target.userId && input.kind !== "WARNING") {
    await notify(
      tx, input.target.userId, "security.enforcement",
      "A moderation action was applied to your account. You may appeal from your account page.",
      "/settings", `enforcement:${action.id}`,
    ).catch(() => {});
  }
  if (input.target.userId && input.kind === "WARNING") {
    await notify(
      tx, input.target.userId, "security.warning",
      `Moderation warning: ${input.reason.slice(0, 300)}`,
      "/settings", `enforcement:${action.id}`,
    ).catch(() => {});
  }
  invalidateRestrictionCache(input.target.userId);
  if (input.target.userId) invalidateBanCache(input.target.userId);
  return { action, idempotent: false };
}

export async function reverseEnforcement(
  tx: Tx,
  actionId: string,
  input: { reversedById: string; actorRole?: string | null; reason: string; requestId?: string; ip?: string; status?: "reversed" | "restored" | "expired" },
) {
  const action = await tx.enforcementAction.findUnique({ where: { id: actionId } });
  if (!action) throw new NotFoundError("ENFORCEMENT_NOT_FOUND", "Enforcement action not found.");
  if (action.status !== "active") {
    throw new ConflictError("ENFORCEMENT_NOT_ACTIVE", `Enforcement is already ${action.status}.`);
  }
  const updated = await tx.enforcementAction.update({
    where: { id: actionId },
    data: {
      status: input.status ?? "reversed",
      reversedById: input.reversedById,
      reversedAt: new Date(),
      reverseReason: input.reason,
    },
  });
  await restore(tx, action);
  await audit(tx, {
    actorId: input.reversedById,
    actorRole: input.actorRole ?? null,
    action: `admin.enforcement.${input.status ?? "reversed"}`,
    targetType: "enforcement",
    targetId: action.id,
    reason: input.reason,
    before: { kind: action.kind, status: "active" },
    after: { status: updated.status },
    requestId: input.requestId,
    ip: input.ip,
  });
  if (action.targetUserId) {
    await notify(
      tx, action.targetUserId, "security.enforcement_reversed",
      "A moderation action on your account was reversed or expired.",
      "/settings", `enforcement-reversed:${action.id}`,
    ).catch(() => {});
    invalidateRestrictionCache(action.targetUserId);
    invalidateBanCache(action.targetUserId);
  }
  return updated;
}

// ---- Propagation checks (REST/search/realtime seams) ----
// Bounded 10s cache; enforcement writes invalidate in-process. Expired
// actions are never effective even before the expiry processor runs.
const restrictionCache = new Map<string, { kinds: Set<string>; at: number }>();
export function invalidateRestrictionCache(userId?: string | null): void {
  if (userId) restrictionCache.delete(userId);
  else restrictionCache.clear();
}

export async function activeRestrictions(userId: string): Promise<Set<string>> {
  const hit = restrictionCache.get(userId);
  if (hit && Date.now() - hit.at < 10_000) return hit.kinds;
  const rows = await db.enforcementAction.findMany({
    where: {
      targetUserId: userId,
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: { kind: true },
  });
  const kinds = new Set(rows.map((r) => r.kind));
  if (restrictionCache.size > 5000) restrictionCache.clear();
  restrictionCache.set(userId, { kinds, at: Date.now() });
  return kinds;
}

export async function assertNotRestricted(userId: string, kind: EnforcementKind, message: string): Promise<void> {
  const kinds = await activeRestrictions(userId);
  if (kinds.has(kind)) {
    throw new ConflictError("ACCOUNT_RESTRICTED", message);
  }
}

/** Operator-processed expiry (no worker): idempotent, audited. */
export async function processEnforcementExpiry(limit = 100): Promise<{ expired: number }> {
  const due = await db.enforcementAction.findMany({
    where: { status: "active", expiresAt: { lte: new Date() } },
    orderBy: { expiresAt: "asc" },
    take: limit,
    select: { id: true },
  });
  let expired = 0;
  for (const row of due) {
    try {
      await db.$transaction(async (tx) => {
        await reverseEnforcement(tx, row.id, {
          reversedById: "system",
          reason: "Temporary enforcement expired (scheduled restoration).",
          status: "expired",
        });
      });
      expired += 1;
    } catch {
      // Already reversed/expired concurrently — idempotent skip.
    }
  }
  return { expired };
}
