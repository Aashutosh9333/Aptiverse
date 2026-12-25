import { createHash } from "node:crypto";
import { ValidationError } from "../../shared/errors.js";
import {
  localMediaStorage,
  newStorageKey,
  validateMedia,
} from "../portfolio/media.js";
import { env } from "../../config/env.js";

// B07 private attachments. Reuses the B04 storage adapter seam
// (localMediaStorage/newStorageKey) and image validation (magic bytes,
// metadata stripping, dimension bounds). Bytes never live in PostgreSQL
// and are only served through the participant-authorized download route.
//
// Allowed: PNG/JPEG/WebP images, PDF, DOCX, plain text. Type is decided
// by content, never by the client Content-Type or filename extension.
// Executables, archives, HTML/SVG (script-bearing) and unknown binaries
// are rejected. No server-side fetch of user URLs exists anywhere in
// messaging (link previews are not generated — SSRF surface is zero).
// Malware scanning is NOT performed by this adapter; production must
// front the storage seam with scanning/object storage (documented gate,
// same as B04-B06 document storage).

export interface ValidatedAttachment {
  kind: "IMAGE" | "FILE";
  mimeType: string;
  extension: string;
  width: number | null;
  height: number | null;
  bytes: Buffer;
  sha256: string;
}

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function isPdf(b: Buffer): boolean {
  return b.length > 5 && b.toString("ascii", 0, 5) === "%PDF-";
}

function isZip(b: Buffer): boolean {
  return (
    b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04
  );
}

/**
 * DOCX is a ZIP container; require the OOXML word-processing parts so a
 * renamed arbitrary zip/executable payload is rejected. We scan local
 * file headers for entry names (bounded) without extracting anything.
 */
export function isDocx(b: Buffer): boolean {
  if (!isZip(b)) return false;
  const haystack = b.subarray(0, Math.min(b.length, 1_000_000)).toString("latin1");
  return (
    haystack.includes("[Content_Types].xml") &&
    haystack.includes("word/document.xml")
  );
}

/** Plain text: valid UTF-8, no NUL/control bytes (tab/newline/CR allowed). */
export function isPlainText(b: Buffer): boolean {
  if (b.length === 0) return false;
  for (const byte of b.subarray(0, Math.min(b.length, 65_536))) {
    if (byte === 0) return false;
    if (byte < 0x09 || (byte > 0x0d && byte < 0x20)) return false;
  }
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(b);
    return true;
  } catch {
    return false;
  }
}

export function validateAttachment(input: Buffer): ValidatedAttachment {
  if (input.length === 0) {
    throw new ValidationError("ATTACHMENT_EMPTY", "Attachment is empty.");
  }
  if (input.length > env.MESSAGING_ATTACHMENT_MAX_BYTES) {
    throw new ValidationError(
      "ATTACHMENT_TOO_LARGE",
      `Attachment exceeds ${env.MESSAGING_ATTACHMENT_MAX_BYTES} bytes.`,
    );
  }
  const finish = (
    kind: "IMAGE" | "FILE",
    mimeType: string,
    extension: string,
    bytes: Buffer,
    width: number | null = null,
    height: number | null = null,
  ): ValidatedAttachment => ({
    kind,
    mimeType,
    extension,
    width,
    height,
    bytes,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });

  // Images: B04 validator (magic bytes + metadata strip + dimensions).
  // It enforces MEDIA_MAX_BYTES (default 2 MB) which is stricter than the
  // attachment cap; that stricter bound wins for images by design.
  const looksImage =
    (input.length > 8 && input[0] === 0x89 && input[1] === 0x50) ||
    (input.length > 3 && input[0] === 0xff && input[1] === 0xd8) ||
    (input.length > 12 && input.toString("ascii", 0, 4) === "RIFF");
  if (looksImage) {
    const validated = validateMedia("cover", input);
    return finish(
      "IMAGE",
      validated.mimeType,
      validated.extension,
      validated.bytes,
      validated.width,
      validated.height,
    );
  }
  if (isPdf(input)) return finish("FILE", "application/pdf", "pdf", input);
  if (isDocx(input)) return finish("FILE", DOCX_MIME, "docx", input);
  if (isPlainText(input)) return finish("FILE", "text/plain", "txt", input);
  throw new ValidationError(
    "ATTACHMENT_TYPE_NOT_ALLOWED",
    "Attachments must be PNG, JPEG, WebP, PDF, DOCX or plain text files.",
  );
}

/** Sanitize a client filename for display/download headers only. */
export function safeFileName(raw: string, fallbackExt: string): string {
  const cleaned = raw
    .replace(/[\\/\0-\x1f\x7f]/g, "")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 160);
  return cleaned || `attachment.${fallbackExt}`;
}

export { localMediaStorage, newStorageKey };
