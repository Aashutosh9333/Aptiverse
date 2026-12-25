// Small security utilities: safe external URLs and rich-text note
// sanitization. Both are pure functions so they are trivially testable.

const PRIVATE_IPV4 =
  /^(10\.|127\.|0\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|192\.0\.[02]\.|198\.(1[89])\.|2(4\d|5[0-5])\.)/;

/**
 * True only for absolute http(s) URLs with a public-looking host and no
 * embedded credentials. Rejects javascript:/data:/file: schemes, localhost,
 * *.local and private/loopback/link-local IP literals — user-submitted
 * resource links must never point at internal addresses.
 */
export function isSafeExternalUrl(value: unknown): boolean {
  if (typeof value !== "string" || value.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return false;
  }
  if (
    host.includes(":") &&
    (host === "::1" ||
      host === "::" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      // IPv4-mapped/compatible forms of loopback/private addresses.
      host.startsWith("::ffff:7f") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:a9fe:") ||
      host.startsWith("::ffff:0a") ||
      host.startsWith("::ffff:c0a8:"))
  ) {
    return false;
  }
  if (PRIVATE_IPV4.test(host)) return false;
  return true;
}

const SCRIPT_TAG = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
const SCRIPT_TAG_OPEN = /<\/?script\b[^>]*>/gi;
const EVENT_HANDLER_ATTR = /[\s/]on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_TAG =
  /<\/?(svg|math|iframe|object|embed|form|base|link|meta|title|textarea|noscript|template)\b[^>]*>/gi;
const DANGEROUS_SCHEME = /(javascript|vbscript|data\s*:\s*text\/html)\s*:/gi;

/** Strip script tags, inline event handlers and dangerous URL schemes. */
export function sanitizeString(value: string): string {
  return value
    .replace(SCRIPT_TAG, "")
    .replace(SCRIPT_TAG_OPEN, "")
    .replace(DANGEROUS_TAG, "")
    .replace(EVENT_HANDLER_ATTR, "")
    .replace(DANGEROUS_SCHEME, "");
}

const BLOCKED_NODE_TYPES = new Set([
  "script",
  "iframe",
  "object",
  "embed",
  "form",
  "link",
  "meta",
  "base",
]);

const MAX_DEPTH = 64;

/**
 * Recursively sanitize rich-text note JSON (Tiptap/ProseMirror-shaped or
 * arbitrary JSON): drops script-like nodes, `on*` attribute keys, and
 * href/src values with dangerous schemes; sanitizes every string leaf.
 * Depth-capped so hostile nesting cannot overflow the stack.
 */
export function sanitizeNoteContent(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return null;
  if (typeof value === "string") return sanitizeString(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeNoteContent(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (
      typeof record.type === "string" &&
      BLOCKED_NODE_TYPES.has(record.type.toLowerCase())
    ) {
      return undefined;
    }
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(record)) {
      if (/^on\w+$/i.test(key)) continue;
      if (
        (key === "href" || key === "src") &&
        typeof val === "string" &&
        !isSafeExternalUrl(val) &&
        !val.startsWith("/") &&
        !val.startsWith("#") &&
        !val.toLowerCase().startsWith("mailto:")
      ) {
        continue;
      }
      const cleaned = sanitizeNoteContent(val, depth + 1);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return out;
  }
  return value;
}
