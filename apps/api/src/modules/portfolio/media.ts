import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { env, isProduction } from "../../config/env.js";
import { UnavailableError, ValidationError } from "../../shared/errors.js";

// B04 media: avatar/cover images + resume PDF.
// - Type is decided by magic bytes, never by the client Content-Type alone.
// - Size is capped (MEDIA_MAX_BYTES, default 2 MB); dimensions are parsed
//   and bounded; image metadata (EXIF/XMP/text chunks) is stripped.
// - Bytes live behind a storage adapter, never in PostgreSQL. The dev
//   adapter writes to MEDIA_STORAGE_DIR (default ./.data/media). In
//   production MEDIA_STORAGE_DIR must point at persistent storage, or the
//   adapter must be replaced with object storage (S3-compatible) behind
//   the same interface — no paid service is required by the code.

export type MediaKind = "avatar" | "cover" | "resume";

export interface ValidatedMedia {
  mimeType: string;
  extension: string;
  width: number | null;
  height: number | null;
  bytes: Buffer;
}

const MAX_DIMENSION = 4096;
const MIN_AVATAR_DIMENSION = 64;

function isPng(b: Buffer): boolean {
  return (
    b.length > 8 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  );
}
function isJpeg(b: Buffer): boolean {
  return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}
function isWebp(b: Buffer): boolean {
  return (
    b.length > 12 &&
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  );
}
function isPdf(b: Buffer): boolean {
  return b.length > 5 && b.toString("ascii", 0, 5) === "%PDF-";
}

/** Strip PNG ancillary text/EXIF chunks (keep rendering-critical chunks). */
export function stripPngMetadata(input: Buffer): Buffer {
  const keep = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "bKGD", "pHYs"]);
  const chunks: Buffer[] = [input.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= input.length) {
    const length = input.readUInt32BE(offset);
    const type = input.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > input.length) break;
    if (keep.has(type)) chunks.push(input.subarray(offset, end));
    offset = end;
    if (type === "IEND") break;
  }
  return Buffer.concat(chunks);
}

/** Strip JPEG APPn/COM segments (EXIF/XMP/comments live there). */
export function stripJpegMetadata(input: Buffer): Buffer {
  const parts: Buffer[] = [input.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= input.length) {
    if (input[offset] !== 0xff) break;
    const marker = input[offset + 1];
    if (marker === 0xda) {
      // Start of scan: the rest is image data, keep verbatim.
      parts.push(input.subarray(offset));
      return Buffer.concat(parts);
    }
    if (marker === 0xd9) {
      parts.push(input.subarray(offset, offset + 2));
      return Buffer.concat(parts);
    }
    const length = input.readUInt16BE(offset + 2);
    const end = offset + 2 + length;
    if (end > input.length) break;
    const isAppOrComment =
      (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    // Keep APP0 JFIF header (rendering), drop APP1+ (EXIF/XMP) and comments.
    if (!isAppOrComment || marker === 0xe0) {
      parts.push(input.subarray(offset, end));
    }
    offset = end;
  }
  parts.push(input.subarray(offset));
  return Buffer.concat(parts);
}

/** Strip WebP EXIF/XMP chunks and fix the RIFF size. */
export function stripWebpMetadata(input: Buffer): Buffer {
  const chunks: Buffer[] = [];
  let offset = 12;
  while (offset + 8 <= input.length) {
    const type = input.toString("ascii", offset, offset + 4);
    const length = input.readUInt32LE(offset + 4);
    const end = offset + 8 + length + (length % 2);
    if (end > input.length) break;
    if (type !== "EXIF" && type !== "XMP ") {
      chunks.push(input.subarray(offset, end));
    }
    offset = end;
  }
  const body = Buffer.concat([Buffer.from("WEBP"), ...chunks]);
  const header = Buffer.alloc(8);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

export function imageDimensions(
  mimeType: string,
  b: Buffer,
): { width: number; height: number } | null {
  try {
    if (mimeType === "image/png" && b.length >= 24) {
      return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    }
    if (mimeType === "image/jpeg") {
      let offset = 2;
      while (offset + 9 < b.length) {
        if (b[offset] !== 0xff) return null;
        const marker = b[offset + 1];
        const length = b.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          return {
            height: b.readUInt16BE(offset + 5),
            width: b.readUInt16BE(offset + 7),
          };
        }
        offset += 2 + length;
      }
      return null;
    }
    if (mimeType === "image/webp" && b.length >= 30) {
      const chunk = b.toString("ascii", 12, 16);
      if (chunk === "VP8X") {
        return {
          width: 1 + b.readUIntLE(24, 3),
          height: 1 + b.readUIntLE(27, 3),
        };
      }
      if (chunk === "VP8L") {
        const bits = b.readUInt32LE(21);
        return {
          width: 1 + (bits & 0x3fff),
          height: 1 + ((bits >> 14) & 0x3fff),
        };
      }
      if (chunk === "VP8 ") {
        return {
          width: b.readUInt16LE(26) & 0x3fff,
          height: b.readUInt16LE(28) & 0x3fff,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Validate + sanitize an upload. Throws ValidationError on any problem. */
export function validateMedia(kind: MediaKind, input: Buffer): ValidatedMedia {
  if (input.length === 0) {
    throw new ValidationError("MEDIA_EMPTY", "Upload is empty.");
  }
  if (input.length > env.MEDIA_MAX_BYTES) {
    throw new ValidationError(
      "MEDIA_TOO_LARGE",
      `Upload exceeds ${env.MEDIA_MAX_BYTES} bytes.`,
    );
  }
  if (kind === "resume") {
    if (!isPdf(input)) {
      throw new ValidationError(
        "MEDIA_TYPE_NOT_ALLOWED",
        "Resume must be a PDF file.",
      );
    }
    return {
      mimeType: "application/pdf",
      extension: "pdf",
      width: null,
      height: null,
      bytes: input,
    };
  }
  let mimeType: string;
  let extension: string;
  let bytes: Buffer;
  if (isPng(input)) {
    mimeType = "image/png";
    extension = "png";
    bytes = stripPngMetadata(input);
  } else if (isJpeg(input)) {
    mimeType = "image/jpeg";
    extension = "jpg";
    bytes = stripJpegMetadata(input);
  } else if (isWebp(input)) {
    mimeType = "image/webp";
    extension = "webp";
    bytes = stripWebpMetadata(input);
  } else {
    throw new ValidationError(
      "MEDIA_TYPE_NOT_ALLOWED",
      "Image must be PNG, JPEG or WebP.",
    );
  }
  const dims = imageDimensions(mimeType, bytes);
  if (!dims || dims.width < 1 || dims.height < 1) {
    throw new ValidationError(
      "MEDIA_INVALID_IMAGE",
      "Could not read image dimensions.",
    );
  }
  if (dims.width > MAX_DIMENSION || dims.height > MAX_DIMENSION) {
    throw new ValidationError(
      "MEDIA_DIMENSIONS_TOO_LARGE",
      `Image dimensions must be at most ${MAX_DIMENSION}px.`,
    );
  }
  if (
    kind === "avatar" &&
    (dims.width < MIN_AVATAR_DIMENSION || dims.height < MIN_AVATAR_DIMENSION)
  ) {
    throw new ValidationError(
      "MEDIA_DIMENSIONS_TOO_SMALL",
      `Avatar must be at least ${MIN_AVATAR_DIMENSION}×${MIN_AVATAR_DIMENSION}px.`,
    );
  }
  return { mimeType, extension, width: dims.width, height: dims.height, bytes };
}

export interface MediaStorage {
  put(key: string, bytes: Buffer): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

function storageDir(): string {
  if (env.MEDIA_STORAGE_DIR) return env.MEDIA_STORAGE_DIR;
  if (isProduction) {
    throw new UnavailableError(
      "MEDIA_STORAGE_NOT_CONFIGURED",
      "Media storage is not configured on this deployment.",
    );
  }
  return join(process.cwd(), ".data", "media");
}

/** Local-disk adapter (dev / single-instance). Keys are server-generated. */
export const localMediaStorage: MediaStorage = {
  async put(key, bytes) {
    const path = join(storageDir(), key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  },
  async get(key) {
    try {
      return await readFile(join(storageDir(), key));
    } catch {
      return null;
    }
  },
  async delete(key) {
    await rm(join(storageDir(), key), { force: true });
  },
};

/** Opaque storage key: no user id, no original filename, unguessable. */
export function newStorageKey(extension: string): string {
  const id = randomUUID();
  const shard = createHash("sha256").update(id).digest("hex").slice(0, 2);
  return `${shard}/${id}.${extension}`;
}
