// Shared B10 handler helpers: strict parsing, bounded pagination, public
// ids, deduped notifications. No domain logic lives here.
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { ValidationError } from "../../shared/errors.js";

export function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body ?? {});
  if (!r.success) {
    throw new ValidationError("VALIDATION_ERROR", "Invalid payload.", {
      issues: r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  return r.data;
}

export const pageQuery = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    cursor: z.string().max(128).optional(),
    q: z.string().max(200).optional(),
  })
  .passthrough();

export const reasonField = z.string().trim().min(3).max(2000);
export const optionalPassword = z.string().min(1).max(128).optional();
export const idempotencyField = z.string().min(8).max(200).optional();

/** Human-facing id, e.g. MOD-2026-8FK2QX. Unique in DB; retry on collision. */
export function publicId(prefix: string): string {
  const rand = randomBytes(4).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase().padEnd(6, "X");
  return `${prefix}-${new Date().getUTCFullYear()}-${rand}`;
}

type Tx = Prisma.TransactionClient;

/** Deduped in-app notification; text is content-free (no report details). */
export async function notify(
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

export const iso = (d: Date | string | null | undefined): string | null =>
  d ? new Date(d).toISOString() : null;

export const fmtDate = (d: Date | string): string =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short", day: "2-digit", year: "numeric", timeZone: "UTC",
  });

/** CSV cell with spreadsheet formula-injection escaping. */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** Canonical JSON (sorted keys) so approval params hashes survive JSONB
 *  key reordering between request and dual-control execution. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}
export function paramsHash(params: unknown): string {
  return createHash("sha256").update(stableStringify(params)).digest("hex");
}
