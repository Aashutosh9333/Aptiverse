import type { AuditEntry } from "../types/audit.types";

/** Mask emails, tokens and long identifiers before showing audit details. */
export function sanitizeAuditText(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, (m) => `${m[0]}•••@${m.split("@")[1]}`)
    .replace(/\b(token|secret|password|key)[=:]\s*\S+/gi, "$1=•••")
    .replace(/\b[0-9a-f]{24,}\b/gi, "•••");
}
export function sanitizeAuditDisplay(entry: AuditEntry): AuditEntry {
  return { ...entry, detail: sanitizeAuditText(entry.detail), target: sanitizeAuditText(entry.target) };
}
