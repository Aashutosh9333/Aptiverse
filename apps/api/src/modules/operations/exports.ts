// B10 admin exports: dual-approved, bounded, private-file, expiring.
// CSV cells are formula-injection escaped. Kinds: analytics, case, audit,
// organization, user — field-filtered, never secrets/message bodies.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { env } from "../../config/env.js";
import { db } from "../../lib/db.js";
import { ValidationError } from "../../shared/errors.js";
import { toCsv } from "../admin/shared.js";
import { exportDir } from "../settings/export.js";

export const EXPORT_KINDS = ["analytics", "case", "audit", "organization", "user"] as const;
export type ExportKind = (typeof EXPORT_KINDS)[number];
const MAX_ROWS = 5000;

function adminExportDir(): string {
  return join(exportDir(), "admin");
}

export async function deleteAdminExportFile(storageKey: string | null): Promise<void> {
  if (!storageKey) return;
  const base = resolve(adminExportDir());
  const path = resolve(join(base, storageKey));
  if (!path.startsWith(base)) return;
  await rm(path, { force: true });
}

export async function readAdminExportFile(storageKey: string): Promise<Buffer> {
  const base = resolve(adminExportDir());
  const path = resolve(join(base, storageKey));
  if (!path.startsWith(base)) throw new ValidationError("INVALID_EXPORT", "Invalid export reference.");
  return readFile(path);
}

async function buildCsv(kind: ExportKind, params: Record<string, unknown>): Promise<{ csv: string; rows: number }> {
  const since = params.since ? new Date(String(params.since)) : new Date(Date.now() - 30 * 86_400_000);
  switch (kind) {
    case "audit": {
      const rows = await db.adminAuditLog.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "asc" }, take: MAX_ROWS,
        select: { id: true, createdAt: true, actorId: true, actorRole: true, action: true, targetType: true, targetId: true, outcome: true, reason: true },
      });
      return {
        rows: rows.length,
        csv: toCsv(
          ["id", "createdAt", "actorId", "actorRole", "action", "targetType", "targetId", "outcome", "reason"],
          rows.map((r) => [r.id, r.createdAt.toISOString(), r.actorId, r.actorRole, r.action, r.targetType, r.targetId, r.outcome, r.reason]),
        ),
      };
    }
    case "case": {
      const caseId = String(params.caseId ?? "");
      if (!caseId) throw new ValidationError("CASE_REQUIRED", "case export requires params.caseId.");
      const kase = await db.moderationCase.findFirst({
        where: { OR: [{ id: caseId }, { publicId: caseId }] },
        include: {
          reports: { include: { report: true } },
          decisions: true, enforcement: true, appeals: true,
        },
      });
      if (!kase) throw new ValidationError("CASE_NOT_FOUND", "Case not found.");
      const lines: unknown[][] = [
        ["case", kase.publicId, kase.title, kase.category, kase.status, kase.createdAt.toISOString()],
        ...kase.reports.map(({ report: r }) => ["report", r.publicId, r.category, r.status, "", r.createdAt.toISOString()]),
        ...kase.decisions.map((d) => ["decision", d.id, d.type, d.status, d.rationale, d.createdAt.toISOString()]),
        ...kase.enforcement.map((e) => ["enforcement", e.id, e.kind, e.status, e.reason, e.createdAt.toISOString()]),
        ...kase.appeals.map((a) => ["appeal", a.publicId, a.status, a.outcome ?? "", "", a.createdAt.toISOString()]),
      ];
      // Reporter identity and internal notes are never exported.
      return { rows: lines.length, csv: toCsv(["section", "id", "type", "status", "detail", "createdAt"], lines) };
    }
    case "organization": {
      const rows = await db.organization.findMany({
        orderBy: { createdAt: "asc" }, take: MAX_ROWS,
        select: {
          id: true, name: true, slug: true, status: true, verificationStatus: true,
          createdAt: true, _count: { select: { members: true, jobs: true } },
        },
      });
      return {
        rows: rows.length,
        csv: toCsv(
          ["id", "name", "slug", "status", "verificationStatus", "members", "jobs", "createdAt"],
          rows.map((r) => [r.id, r.name, r.slug, r.status, r.verificationStatus, r._count.members, r._count.jobs, r.createdAt.toISOString()]),
        ),
      };
    }
    case "user": {
      const rows = await db.user.findMany({
        where: { isAnonymous: false },
        orderBy: { createdAt: "asc" }, take: MAX_ROWS,
        select: { id: true, name: true, email: true, role: true, banned: true, emailVerified: true, createdAt: true },
      });
      return {
        rows: rows.length,
        csv: toCsv(
          ["id", "name", "email", "legacyRole", "banned", "emailVerified", "createdAt"],
          rows.map((r) => [r.id, r.name, r.email, r.role, r.banned, r.emailVerified, r.createdAt.toISOString()]),
        ),
      };
    }
    case "analytics": {
      const [users, reports, cases, decisions] = await Promise.all([
        db.user.count({ where: { isAnonymous: false, createdAt: { gte: since } } }),
        db.contentReport.groupBy({ by: ["category"], where: { createdAt: { gte: since } }, _count: true }),
        db.moderationCase.groupBy({ by: ["status"], _count: true }),
        db.moderationDecision.groupBy({ by: ["type"], where: { createdAt: { gte: since } }, _count: true }),
      ]);
      const lines: unknown[][] = [
        ["newUsers", "", users],
        ...reports.map((r) => ["reportsByCategory", r.category, r._count]),
        ...cases.map((c) => ["casesByStatus", c.status, c._count]),
        ...decisions.map((d) => ["decisionsByType", d.type, d._count]),
      ];
      return { rows: lines.length, csv: toCsv(["metric", "dimension", "value"], lines) };
    }
    default:
      throw new ValidationError("INVALID_EXPORT_KIND", `Unknown export kind ${kind}.`);
  }
}

export async function generateAdminExport(exportId: string): Promise<void> {
  const row = await db.adminExportRequest.findUnique({ where: { id: exportId } });
  if (!row || row.status !== "approved") return;
  await db.adminExportRequest.update({ where: { id: exportId }, data: { status: "processing" } });
  try {
    const { csv, rows } = await buildCsv(row.kind as ExportKind, (row.params ?? {}) as Record<string, unknown>);
    const key = `${row.requestedById}/${row.id}.csv`;
    const path = join(adminExportDir(), key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, csv, "utf8");
    await db.adminExportRequest.update({
      where: { id: exportId },
      data: {
        status: "ready", storageKey: key, sizeBytes: Buffer.byteLength(csv),
        rowCount: rows, completedAt: new Date(),
        expiresAt: new Date(Date.now() + (env.DATA_EXPORT_TTL_HOURS ?? 72) * 3_600_000),
      },
    });
  } catch (err) {
    await db.adminExportRequest.update({
      where: { id: exportId },
      data: { status: "failed", errorCode: (err as { code?: string }).code ?? "EXPORT_FAILED" },
    });
    throw err;
  }
}
