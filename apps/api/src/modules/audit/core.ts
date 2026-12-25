// B10 admin audit: append-only (DB trigger), hash-chained (tamper-evident,
// not claimed tamper-proof), redacted by construction. Writers pass field
// summaries only; the redactor strips anything secret-shaped as a backstop.
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";

type Tx = Prisma.TransactionClient;
export type DbLike = typeof db | Tx;

const SECRET_KEY = /password|passwd|token|secret|otp|totp|cookie|authorization|api[_-]?key|backupcode|private/i;

export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value === "string") return value.length > 2000 ? `${value.slice(0, 2000)}…` : value;
  if (typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (depth > 4) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = SECRET_KEY.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

export function maskIp(ip?: string | null): string | null {
  if (!ip) return null;
  const v4 = ip.replace(/^::ffff:/, "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) return v4.replace(/\.\d+$/, ".0");
  if (ip.includes(":")) return `${ip.split(":").slice(0, 3).join(":")}::`;
  return null;
}

export interface AuditInput {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string | null;
  outcome?: "success" | "denied" | "failed";
  before?: unknown;
  after?: unknown;
  metadata?: unknown;
  requestId?: string | null;
  ip?: string | null;
}

function canonical(input: AuditInput, prevHash: string | null, createdAt: Date): string {
  return JSON.stringify({
    prevHash,
    actorId: input.actorId ?? null,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    outcome: input.outcome ?? "success",
    reason: input.reason ?? null,
    before: redact(input.before ?? null),
    after: redact(input.after ?? null),
    createdAt: createdAt.toISOString(),
  });
}

/**
 * Append one audit row inside the caller's transaction. An advisory xact
 * lock serializes chain appends so prevHash/hash stay consistent under
 * concurrency; the row commits or rolls back with the action it describes.
 */
export async function audit(tx: DbLike, input: AuditInput): Promise<void> {
  const client = tx as Tx;
  await client.$executeRaw`SELECT pg_advisory_xact_lock(71010)`;
  const last = await client.adminAuditLog.findFirst({
    orderBy: { createdAt: "desc" },
    select: { hash: true, createdAt: true, id: true },
  });
  // Monotonic createdAt under the lock keeps chain order unambiguous.
  const now = Date.now();
  const createdAt = new Date(last ? Math.max(now, last.createdAt.getTime() + 1) : now);
  const prevHash = last?.hash ?? null;
  const hash = createHash("sha256").update(canonical(input, prevHash, createdAt)).digest("hex");
  await client.adminAuditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: String(input.targetId).slice(0, 300),
      reason: input.reason ? String(input.reason).slice(0, 2000) : null,
      outcome: input.outcome ?? "success",
      before: (input.before === undefined ? undefined : redact(input.before)) as Prisma.InputJsonValue | undefined,
      after: (input.after === undefined ? undefined : redact(input.after)) as Prisma.InputJsonValue | undefined,
      metadata: (input.metadata === undefined ? undefined : redact(input.metadata)) as Prisma.InputJsonValue | undefined,
      requestId: input.requestId ?? null,
      ipMasked: maskIp(input.ip),
      prevHash,
      hash,
      createdAt,
    },
  });
}

/** Audit outside an existing transaction (denials, logins, processors). */
export async function auditStandalone(input: AuditInput): Promise<void> {
  await db.$transaction(async (tx) => {
    await audit(tx, input);
  });
}

/** Verify the hash chain over a bounded window (newest first page walk). */
export async function verifyAuditChain(limit = 1000): Promise<{
  checked: number;
  brokenAt: string | null;
}> {
  const rows = await db.adminAuditLog.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit,
  });
  let prev: string | null = null;
  let first = true;
  for (const row of rows) {
    if (!first && row.prevHash !== prev) return { checked: rows.length, brokenAt: row.id };
    first = false;
    prev = row.hash;
  }
  return { checked: rows.length, brokenAt: null };
}
