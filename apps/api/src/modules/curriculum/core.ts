// B09 curriculum authorization + audit/notification helpers.
// Roles are assignment rows (a user may hold several); platform admin is
// implicit. Learner and B03 reviewer roles grant NO curriculum access.
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import { ForbiddenError } from "../../shared/errors.js";

export const CURRICULUM_ROLES = [
  "CURRICULUM_ADMIN",
  "CURRICULUM_ARCHITECT",
  "CONTENT_AUTHOR",
  "CONTENT_REVIEWER",
  "CONTENT_PUBLISHER",
] as const;
export type CurriculumRole = (typeof CURRICULUM_ROLES)[number];

export const PERMISSIONS = [
  "curriculum.read",
  "curriculum.structure.write",
  "curriculum.lessons.write",
  "curriculum.assessments.write",
  "curriculum.resources.write",
  "curriculum.review",
  "curriculum.publish",
  "curriculum.analytics.read",
  "curriculum.import",
  "curriculum.export",
  "curriculum.generate",
  "curriculum.roles.manage",
  "curriculum.audit.read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<CurriculumRole, Permission[]> = {
  CURRICULUM_ADMIN: [...PERMISSIONS],
  CURRICULUM_ARCHITECT: [
    "curriculum.read", "curriculum.structure.write", "curriculum.lessons.write",
    "curriculum.assessments.write", "curriculum.resources.write",
    "curriculum.analytics.read", "curriculum.import", "curriculum.export",
    "curriculum.generate",
  ],
  CONTENT_AUTHOR: [
    "curriculum.read", "curriculum.lessons.write",
    "curriculum.assessments.write", "curriculum.resources.write",
    "curriculum.generate",
  ],
  CONTENT_REVIEWER: ["curriculum.read", "curriculum.review", "curriculum.analytics.read"],
  CONTENT_PUBLISHER: [
    "curriculum.read", "curriculum.publish", "curriculum.analytics.read",
    "curriculum.export",
  ],
};

export function permissionsFor(roles: string[], platformRole?: string | null): Permission[] {
  if (platformRole === "admin") return [...PERMISSIONS];
  const out = new Set<Permission>();
  for (const r of roles) {
    const perms = ROLE_PERMISSIONS[r as CurriculumRole];
    if (perms) perms.forEach((p) => out.add(p));
  }
  return [...out];
}

export interface CurriculumActor {
  userId: string;
  platformRole: string | null;
  roles: string[];
  permissions: Permission[];
  isAdmin: boolean;
}

export async function loadActor(user: { id: string; role?: string | null }): Promise<CurriculumActor> {
  const rows = await db.curriculumRoleAssignment.findMany({
    where: { userId: user.id },
    select: { role: true },
  });
  const roles = rows.map((r) => r.role);
  return {
    userId: user.id,
    platformRole: user.role ?? null,
    roles,
    permissions: permissionsFor(roles, user.role),
    isAdmin: user.role === "admin" || roles.includes("CURRICULUM_ADMIN"),
  };
}

export function requirePermission(actor: CurriculumActor, permission: Permission): void {
  if (!actor.permissions.includes(permission)) {
    throw new ForbiddenError(
      "CURRICULUM_FORBIDDEN",
      `Curriculum permission ${permission} is required.`,
    );
  }
}

type Tx = Prisma.TransactionClient;

export async function audit(
  tx: Tx,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await tx.curriculumAuditLog.create({
    data: { actorId, action, entityType, entityId, metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}

/** Deduped in-app notification (B03 pattern). Content-free: no answers,
 *  private tests or document bodies ever enter notification text. */
export async function notifyCurriculum(
  tx: Tx,
  userId: string,
  type: string,
  text: string,
  href: string,
  dedupeKey: string,
): Promise<void> {
  await tx.notification.upsert({
    where: { dedupeKey },
    update: {},
    create: { userId, type, text, href, dedupeKey },
  });
}

export const EDITORIAL_STATUSES = [
  "DRAFT", "IN_REVIEW", "CHANGES_REQUESTED", "APPROVED", "PUBLISHED", "ARCHIVED",
] as const;

/** Legacy learner-visibility sync for LearningPath/Topic.status. */
export function legacyStatus(editorial: string, previous?: string): string {
  if (editorial === "PUBLISHED") return "live";
  if (editorial === "ARCHIVED") return "archived";
  if (previous === "coming-soon") return "coming-soon";
  return "draft";
}

export function statusLabel(editorial: string): string {
  switch (editorial) {
    case "PUBLISHED": return "Published";
    case "IN_REVIEW": return "In Review";
    case "CHANGES_REQUESTED": return "Changes Requested";
    case "APPROVED": return "Approved";
    case "ARCHIVED": return "Archived";
    default: return "Draft";
  }
}

/** Cycle check over prerequisite edges (in-memory DFS on the edge set). */
export function hasCycle(
  edges: { sourceType: string; sourceId: string; targetType: string; targetId: string }[],
): boolean {
  const key = (t: string, id: string) => `${t}:${id}`;
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const s = key(e.sourceType, e.sourceId);
    adj.set(s, [...(adj.get(s) ?? []), key(e.targetType, e.targetId)]);
  }
  const state = new Map<string, number>();
  const visit = (node: string): boolean => {
    const st = state.get(node) ?? 0;
    if (st === 1) return true;
    if (st === 2) return false;
    state.set(node, 1);
    for (const next of adj.get(node) ?? []) if (visit(next)) return true;
    state.set(node, 2);
    return false;
  };
  for (const node of adj.keys()) if (visit(node)) return true;
  return false;
}
