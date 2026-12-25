// B11 shared core for help/support/policies/status. One structured
// content format (B09 blockSchema — no second format), safe text
// extraction for FTS, ticket lifecycle rules, DTOs, attachment
// validation and the cookie inventory. Domain routes stay in their
// modules; nothing here authorizes by itself.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { blockSchema, safeText, slugSchema } from "../curriculum/content.js";
import { ValidationError } from "../../shared/errors.js";

export { slugSchema, safeText };
export const blocksSchema = z.array(blockSchema).max(300);
export type Block = z.infer<typeof blockSchema>;

/** Plain-text projection of structured blocks (FTS bodyText, snippets). */
export function blocksToText(blocks: unknown): string {
  if (!Array.isArray(blocks)) return "";
  const parts: string[] = [];
  for (const raw of blocks) {
    const b = raw as Record<string, unknown>;
    for (const key of ["title", "text", "caption", "alt", "attribution", "explanation"]) {
      if (typeof b[key] === "string") parts.push(b[key] as string);
    }
    if (Array.isArray(b.items)) {
      for (const item of b.items) {
        if (typeof item === "string") parts.push(item);
        else if (item && typeof item === "object" && typeof (item as { text?: unknown }).text === "string")
          parts.push((item as { text: string }).text);
      }
    }
    if (Array.isArray(b.rows)) {
      for (const row of b.rows) if (Array.isArray(row)) parts.push(row.join(" "));
    }
    // Code is searchable as text but never executed.
    if (typeof b.code === "string") parts.push((b.code as string).slice(0, 4000));
  }
  return parts.join("\n").slice(0, 100_000);
}

export function readingMinutes(bodyText: string): number {
  const words = bodyText.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function slugifyTitle(title: string): string {
  const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return slug.length >= 2 ? slug : `article-${randomBytes(3).toString("hex")}`;
}

// ---------- Ticket taxonomy + lifecycle ----------
export const TICKET_CATEGORIES = [
  "account", "security", "learning", "project", "review", "portfolio",
  "recruitment", "technical", "privacy", "bug", "feature", "other",
] as const;
export const TICKET_PRIORITIES = ["low", "normal", "high", "critical"] as const;
export const TICKET_STATUSES = [
  "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL",
  "RESOLVED", "CLOSED",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export const ESCALATION_TEAMS = [
  "security", "admin", "curriculum", "engineering", "recruitment",
  "moderation", "privacy",
] as const;
export const NOTE_KINDS = [
  "investigation", "troubleshooting", "recommendation", "escalation",
  "resolution", "general",
] as const;

/** Legal lifecycle edges. A reply alone never resolves a ticket. */
export const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ["ASSIGNED", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL", "RESOLVED", "CLOSED"],
  ASSIGNED: ["OPEN", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL", "RESOLVED", "CLOSED"],
  IN_PROGRESS: ["ASSIGNED", "WAITING_USER", "WAITING_INTERNAL", "RESOLVED", "CLOSED"],
  WAITING_USER: ["IN_PROGRESS", "ASSIGNED", "WAITING_INTERNAL", "RESOLVED", "CLOSED"],
  WAITING_INTERNAL: ["IN_PROGRESS", "ASSIGNED", "WAITING_USER", "RESOLVED", "CLOSED"],
  RESOLVED: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"],
};
export function canTransitionTicket(from: string, to: string): boolean {
  return (TICKET_TRANSITIONS[from as TicketStatus] ?? []).includes(to as TicketStatus);
}
export const ACTIVE_TICKET_STATUSES: TicketStatus[] = [
  "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL",
];

// ---------- Guest ticket access ----------
// Guest tickets are reached only with the one-time-shown recovery token
// (stored as SHA-256 hash, expiring). The public ticket number alone
// grants nothing; guessing it exposes no private data.
export function newGuestToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}
export function guestTokenMatches(token: string, hash: string | null): boolean {
  if (!token || !hash) return false;
  const candidate = Buffer.from(createHash("sha256").update(token).digest("hex"));
  const expected = Buffer.from(hash);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
export const GUEST_TOKEN_TTL_MS = 30 * 24 * 3600_000;

// ---------- Attachments ----------
export const ATTACHMENT_MAX_BYTES = 5_000_000;
export const ATTACHMENT_TYPES: Record<string, { mime: string; ext: string }> = {
  png: { mime: "image/png", ext: "png" },
  jpg: { mime: "image/jpeg", ext: "jpg" },
  webp: { mime: "image/webp", ext: "webp" },
  gif: { mime: "image/gif", ext: "gif" },
  pdf: { mime: "application/pdf", ext: "pdf" },
  txt: { mime: "text/plain", ext: "txt" },
  log: { mime: "text/plain", ext: "log" },
  json: { mime: "application/json", ext: "json" },
  csv: { mime: "text/csv", ext: "csv" },
};

/** Magic-byte sniffing; executables/archives/scripts are always refused. */
export function sniffAttachment(bytes: Buffer): { mime: string; ext: string } | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return ATTACHMENT_TYPES.png;
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return ATTACHMENT_TYPES.jpg;
  if (bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP")
    return ATTACHMENT_TYPES.webp;
  if (bytes.length > 6 && ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)))
    return ATTACHMENT_TYPES.gif;
  if (bytes.length > 5 && bytes.toString("ascii", 0, 5) === "%PDF-")
    return ATTACHMENT_TYPES.pdf;
  // Text family: must be valid UTF-8 without NUL/control bytes and must
  // not start with an executable/script signature.
  if (bytes.length > 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) return null; // MZ executable
  if (bytes.length > 4 && bytes[0] === 0x7f && bytes.toString("ascii", 1, 4) === "ELF") return null;
  const head = bytes.subarray(0, 4096);
  if (head.includes(0)) return null;
  const text = head.toString("utf8");
  if (/^\s*(#!|<\?php|<script|MZ|ELF)/i.test(text)) return null;
  if (/[\x00-\x08\x0e-\x1f]/.test(text)) return null;
  const trimmed = text.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return ATTACHMENT_TYPES.json;
  return ATTACHMENT_TYPES.txt;
}

export function safeFileName(name: string, ext: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "attachment";
  const cleaned = base.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 100);
  const stem = cleaned.replace(/\.[A-Za-z0-9]+$/, "") || "attachment";
  return `${stem}.${ext}`;
}

export function validateAttachment(name: string, bytes: Buffer) {
  if (bytes.length === 0) throw new ValidationError("ATTACHMENT_EMPTY", "Attachment is empty.");
  if (bytes.length > ATTACHMENT_MAX_BYTES)
    throw new ValidationError("ATTACHMENT_TOO_LARGE", `Attachment exceeds ${ATTACHMENT_MAX_BYTES} bytes.`);
  const sniffed = sniffAttachment(bytes);
  if (!sniffed)
    throw new ValidationError(
      "ATTACHMENT_TYPE_NOT_ALLOWED",
      "Only screenshots/images (PNG/JPEG/WebP/GIF), PDF and plain-text logs are allowed. Executables and archives are refused.",
    );
  return {
    mimeType: sniffed.mime,
    extension: sniffed.ext,
    fileName: safeFileName(name, sniffed.ext),
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

// ---------- Cookie inventory (actual implementation only) ----------
export const COOKIE_INVENTORY = [
  {
    name: "Better Auth session cookie",
    category: "necessary",
    purpose: "Keeps you signed in. Set only after sign-in; no consent toggle can disable it.",
    implemented: true,
  },
  {
    name: "Functional preferences",
    category: "functional",
    purpose: "Stored account preferences (theme/language). No functional cookie is set today; this records your choice for future use.",
    implemented: false,
  },
  {
    name: "Analytics",
    category: "analytics",
    purpose: "No analytics cookies or trackers are implemented. Nothing loads unless this is implemented later and you opt in.",
    implemented: false,
  },
  {
    name: "Marketing",
    category: "marketing",
    purpose: "No marketing cookies or trackers are implemented. Nothing loads unless this is implemented later and you opt in.",
    implemented: false,
  },
] as const;

// ---------- Public status services (actual components only) ----------
export const STATUS_SERVICES = [
  { id: "web", name: "Web application" },
  { id: "learning", name: "Learning" },
  { id: "auth", name: "Authentication" },
  { id: "projects", name: "Projects & reviews" },
  { id: "recruitment", name: "Jobs & recruitment" },
  { id: "messaging", name: "Messaging & notifications" },
] as const;
export const STATUS_SERVICE_IDS = STATUS_SERVICES.map((s) => s.id);

// ---------- Policy catalogue ----------
export const POLICY_KEYS = [
  "terms", "privacy", "cookies", "community-guidelines", "acceptable-use",
  "copyright", "recruitment-guidelines", "ai-policy", "accessibility",
] as const;

// ---------- DTO helpers ----------
export const iso = (d: Date | string | null | undefined): string | null =>
  d ? new Date(d).toISOString() : null;

export function pageParams(query: Record<string, unknown>, maxLimit = 50) {
  const page = Math.min(1000, Math.max(1, Number(query.page ?? 1) || 1));
  const limit = Math.min(maxLimit, Math.max(1, Number(query.limit ?? 20) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
export function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, pageCount: Math.max(1, Math.ceil(total / limit)), hasMore: page * limit < total };
}

/** Version compare: block-level added/removed/changed summary (no bodies leaked beyond caller scope). */
export function compareBlocks(before: unknown, after: unknown) {
  const map = (v: unknown) => {
    const m = new Map<string, string>();
    if (Array.isArray(v)) for (const b of v) {
      const block = b as { id?: string };
      if (block.id) m.set(block.id, JSON.stringify(b));
    }
    return m;
  };
  const a = map(before); const b = map(after);
  const added: string[] = []; const removed: string[] = []; const changed: string[] = [];
  for (const [id, json] of b) {
    if (!a.has(id)) added.push(id);
    else if (a.get(id) !== json) changed.push(id);
  }
  for (const id of a.keys()) if (!b.has(id)) removed.push(id);
  return { added, removed, changed, unchanged: [...b.keys()].filter((id) => a.get(id) === b.get(id)).length };
}
