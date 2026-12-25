import type { z } from "zod";
import { ConflictError, ValidationError } from "../../shared/errors.js";
import { isSafeExternalUrl, sanitizeString } from "../../shared/security.js";

// Shared B04 route helpers (profiles/portfolio/professional-records).

export function parseBody<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError("VALIDATION_ERROR", "Validation failed.", {
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  return result.data;
}

/** Plain-text user content: strip markup/scripts, collapse whitespace. */
export function cleanText(value: string): string {
  return sanitizeString(value)
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

export function cleanMultiline(value: string): string {
  return sanitizeString(value)
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

/** Optional safe external URL: empty/null clears, anything else must pass. */
export function cleanUrl(
  value: string | null | undefined,
  field: string,
): string | null {
  if (value === undefined || value === null || value.trim() === "")
    return null;
  const trimmed = value.trim();
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  if (!isSafeExternalUrl(withScheme)) {
    throw new ValidationError(
      "INVALID_URL",
      `${field} must be a safe public http(s) URL.`,
    );
  }
  return withScheme;
}

export function assertVersion(
  current: number,
  expected: number | undefined,
): void {
  if (expected !== undefined && expected !== current) {
    throw new ConflictError(
      "VERSION_CONFLICT",
      "This draft changed since you loaded it. Reload and retry.",
      { currentVersion: current },
    );
  }
}
