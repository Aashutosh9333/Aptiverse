import { createHash, createHmac, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { env, isProduction } from "../config/env.js";
import { UnavailableError } from "../shared/errors.js";
import { logger } from "../shared/logger.js";

// B18 phase 09 — production file-storage adapter.
//
// Drivers:
// - "local": dev disk under MEDIA_STORAGE_DIR (default ./.data/media).
//   REFUSED in production — ephemeral container/host disks lose files
//   and cannot be shared across instances. Signed URLs do not exist;
//   bytes are served only through authorized API routes.
// - "s3": any S3-compatible store (AWS S3, Cloudflare R2, MinIO) via
//   SigV4-signed HTTPS implemented on node:crypto + fetch — no SDK
//   dependency. Objects are PRIVATE by default (no public ACL is ever
//   set); downloads use short-lived presigned GET URLs issued only
//   after the API authorizes the requester.
//
// Upload safety contract (all drivers):
// - Type/size validation happens BEFORE put() (magic bytes, allowlist —
//   see modules/portfolio/media.ts, modules/messaging/attachments.ts).
// - New uploads land under the `quarantine/` key prefix with
//   scanStatus "unscanned". In production an unscanned object is NOT
//   downloadable (assertDownloadable throws) until a malware scanner
//   (MALWARE_SCAN_PROVIDER=external, not bundled/provisioned) marks it
//   "clean" and it is promoted out of quarantine. In development,
//   unscanned downloads are allowed and labelled as such in docs/UI
//   copy must not claim scanning happened.
// - Keys are server-generated, opaque, tenant-prefixed; original
//   filenames never appear in keys (display name lives in PostgreSQL).

export type ScanStatus = "unscanned" | "clean" | "infected";

export interface ObjectStorage {
  readonly driver: "local" | "s3";
  /** True only for durable, instance-shared storage. */
  readonly productionReady: boolean;
  put(key: string, bytes: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
  /** Presigned GET URL (s3 only); null for local — stream via API route. */
  signedDownloadUrl(key: string, expiresSeconds: number): Promise<string | null>;
}

/** Opaque tenant-prefixed key. quarantine=true for fresh uploads. */
export function newObjectKey(
  tenantId: string,
  extension: string,
  quarantine = true,
): string {
  const id = randomUUID();
  const safeTenant = tenantId.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 64);
  const safeExt = extension.replace(/[^a-z0-9]/gi, "").slice(0, 10) || "bin";
  return `${quarantine ? "quarantine/" : ""}${safeTenant}/${id}.${safeExt}`;
}

/** Promotion target once a scan reports clean. */
export function promotedKey(key: string): string {
  return key.startsWith("quarantine/") ? key.slice("quarantine/".length) : key;
}

/**
 * Download gate. Production: only scanStatus "clean" may be downloaded.
 * "infected" is never downloadable anywhere. Development allows
 * "unscanned" so local flows work, but that is not a safety claim.
 */
export function assertDownloadable(scanStatus: ScanStatus): void {
  if (scanStatus === "infected") {
    throw new UnavailableError(
      "FILE_QUARANTINED",
      "This file was quarantined and cannot be downloaded.",
    );
  }
  if (isProduction && scanStatus !== "clean") {
    throw new UnavailableError(
      "FILE_UNSCANNED",
      "This file has not completed malware scanning and cannot be downloaded yet.",
    );
  }
}

const MAX_SIGNED_URL_SECONDS = 3600;

// ---------- Local driver (dev only) ----------

function localDir(): string {
  if (isProduction) {
    throw new UnavailableError(
      "STORAGE_LOCAL_DISABLED_IN_PRODUCTION",
      "Local file storage is disabled in production. Configure STORAGE_DRIVER=s3 (S3/R2) — see docs/backend/B18/phase-09-file-storage-and-uploads.md.",
    );
  }
  return env.MEDIA_STORAGE_DIR ?? join(process.cwd(), ".data", "media");
}

function confinedPath(key: string): string {
  const base = resolve(localDir());
  const path = resolve(join(base, key));
  if (!path.startsWith(base)) {
    throw new UnavailableError("STORAGE_KEY_INVALID", "Invalid storage key.");
  }
  return path;
}

export const localObjectStorage: ObjectStorage = {
  driver: "local",
  productionReady: false,
  async put(key, bytes) {
    const path = confinedPath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes, { mode: 0o600 });
  },
  async get(key) {
    try {
      return await readFile(confinedPath(key));
    } catch {
      return null;
    }
  },
  async delete(key) {
    await rm(confinedPath(key), { force: true });
  },
  async signedDownloadUrl() {
    return null; // local bytes are streamed by authorized API routes only
  },
};

// ---------- S3-compatible driver (SigV4, no SDK) ----------

interface S3Config {
  endpoint: string; // e.g. https://<account>.r2.cloudflarestorage.com
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function signingKey(secret: string, date: string, region: string): Buffer {
  const kDate = hmac(`AWS4${secret}`, date);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, "s3");
  return hmac(kService, "aws4_request");
}

const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");

export class S3ObjectStorage implements ObjectStorage {
  readonly driver = "s3" as const;
  readonly productionReady = true;
  constructor(private cfg: S3Config) {}

  private objectUrl(key: string): URL {
    // Path-style addressing: works for R2, MinIO and S3 alike.
    return new URL(
      `${this.cfg.endpoint.replace(/\/$/, "")}/${this.cfg.bucket}/${encodeKey(key)}`,
    );
  }

  private sign(
    method: string,
    url: URL,
    payloadHash: string,
    extraHeaders: Record<string, string>,
    now: Date,
  ): Record<string, string> {
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const date = amzDate.slice(0, 8);
    const headers: Record<string, string> = {
      host: url.host,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      ...extraHeaders,
    };
    const signedHeaderNames = Object.keys(headers).sort();
    const canonicalHeaders = signedHeaderNames
      .map((n) => `${n}:${headers[n].trim()}\n`)
      .join("");
    const canonicalRequest = [
      method,
      url.pathname,
      url.searchParams.toString(),
      canonicalHeaders,
      signedHeaderNames.join(";"),
      payloadHash,
    ].join("\n");
    const scope = `${date}/${this.cfg.region}/s3/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      scope,
      sha256Hex(canonicalRequest),
    ].join("\n");
    const signature = createHmac(
      "sha256",
      signingKey(this.cfg.secretAccessKey, date, this.cfg.region),
    )
      .update(stringToSign)
      .digest("hex");
    return {
      ...headers,
      Authorization:
        `AWS4-HMAC-SHA256 Credential=${this.cfg.accessKeyId}/${scope}, ` +
        `SignedHeaders=${signedHeaderNames.join(";")}, Signature=${signature}`,
    };
  }

  private async request(
    method: string,
    key: string,
    body?: Buffer,
    contentType?: string,
  ): Promise<Response> {
    const url = this.objectUrl(key);
    const payload = body ?? Buffer.alloc(0);
    const headers = this.sign(
      method,
      url,
      sha256Hex(payload),
      contentType ? { "content-type": contentType } : {},
      new Date(),
    );
    const res = await fetch(url, {
      method,
      headers,
      body: body ? new Uint8Array(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    return res;
  }

  async put(key: string, bytes: Buffer, contentType: string): Promise<void> {
    // No ACL header is ever sent: bucket/object stay private by default.
    const res = await this.request("PUT", key, bytes, contentType);
    if (!res.ok) {
      logger.error("object storage put failed", { status: res.status });
      throw new UnavailableError(
        "STORAGE_UNAVAILABLE",
        "File storage is unavailable right now.",
      );
    }
  }

  async get(key: string): Promise<Buffer | null> {
    const res = await this.request("GET", key);
    if (res.status === 404) return null;
    if (!res.ok) {
      logger.error("object storage get failed", { status: res.status });
      throw new UnavailableError(
        "STORAGE_UNAVAILABLE",
        "File storage is unavailable right now.",
      );
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    const res = await this.request("DELETE", key);
    if (!res.ok && res.status !== 404) {
      logger.error("object storage delete failed", { status: res.status });
      throw new UnavailableError(
        "STORAGE_UNAVAILABLE",
        "File storage is unavailable right now.",
      );
    }
  }

  async signedDownloadUrl(
    key: string,
    expiresSeconds: number,
  ): Promise<string> {
    const expires = Math.min(
      Math.max(1, Math.floor(expiresSeconds)),
      MAX_SIGNED_URL_SECONDS,
    );
    const url = this.objectUrl(key);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const date = amzDate.slice(0, 8);
    const scope = `${date}/${this.cfg.region}/s3/aws4_request`;
    url.searchParams.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
    url.searchParams.set("X-Amz-Credential", `${this.cfg.accessKeyId}/${scope}`);
    url.searchParams.set("X-Amz-Date", amzDate);
    url.searchParams.set("X-Amz-Expires", String(expires));
    url.searchParams.set("X-Amz-SignedHeaders", "host");
    const canonicalRequest = [
      "GET",
      url.pathname,
      url.searchParams.toString(),
      `host:${url.host}\n`,
      "host",
      "UNSIGNED-PAYLOAD",
    ].join("\n");
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      scope,
      sha256Hex(canonicalRequest),
    ].join("\n");
    const signature = createHmac(
      "sha256",
      signingKey(this.cfg.secretAccessKey, date, this.cfg.region),
    )
      .update(stringToSign)
      .digest("hex");
    url.searchParams.set("X-Amz-Signature", signature);
    return url.toString();
  }
}

let cachedStorage: ObjectStorage | null = null;

export function getObjectStorage(): ObjectStorage {
  if (cachedStorage) return cachedStorage;
  if (env.STORAGE_DRIVER === "s3") {
    // env validation guarantees all four are present when driver=s3.
    cachedStorage = new S3ObjectStorage({
      endpoint: env.S3_ENDPOINT!,
      bucket: env.S3_BUCKET!,
      region: env.S3_REGION,
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    });
    logger.info("object storage: s3-compatible (private, signed URLs)");
  } else {
    cachedStorage = localObjectStorage;
    logger.info(
      isProduction
        ? "object storage: local driver selected in production — uploads refused until S3/R2 is configured"
        : "object storage: local disk (dev only)",
    );
  }
  return cachedStorage;
}

export function storageModeLabel(): string {
  return env.STORAGE_DRIVER === "s3"
    ? "s3-compatible (private bucket, signed URLs)"
    : isProduction
      ? "local (DISABLED in production — configure S3/R2)"
      : "local disk (dev only, not production-ready)";
}
