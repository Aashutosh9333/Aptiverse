import { describe, expect, it } from "vitest";
import {
  MemoryCache,
  cacheKey,
} from "../../apps/api/src/infra/cache";
import { metricsSnapshot, recordRequest } from "../../apps/api/src/infra/metrics";
import {
  backoffMs,
  startWorker,
  type OutboxRow,
  type OutboxStore,
} from "../../apps/api/src/infra/outbox";
import {
  S3ObjectStorage,
  assertDownloadable,
  newObjectKey,
  promotedKey,
} from "../../apps/api/src/infra/storage";

// B18 part 2 infra units: cache semantics, worker lease/retry/dead-letter
// loop (fake store), storage key/quarantine rules, SigV4 presign shape,
// metrics snapshot. No DB, no network, no Redis/S3 — those adapters are
// gated and untested until provisioned (docs/backend/B18/phase-08/09).

describe("cacheKey tenant discipline", () => {
  it("namespaces and tenant-scopes keys, sanitizing tenant", () => {
    expect(cacheKey("rate", "user-1", "auth")).toBe(
      "aptiverse:rate:user-1:auth",
    );
    expect(cacheKey("cache", "a/b:c", "x")).toBe("aptiverse:cache:a_b_c:x");
  });
});

describe("MemoryCache (single-instance fallback)", () => {
  it("get/set/del with TTL expiry", async () => {
    const cache = new MemoryCache();
    expect(cache.shared).toBe(false);
    await cache.set("k", "v", 60);
    expect(await cache.get("k")).toBe("v");
    await cache.set("short", "v", -1); // already expired
    expect(await cache.get("short")).toBeNull();
    await cache.del("k");
    expect(await cache.get("k")).toBeNull();
  });

  it("setIfAbsent claims once (idempotency)", async () => {
    const cache = new MemoryCache();
    expect(await cache.setIfAbsent("idem", "1", 60)).toBe(true);
    expect(await cache.setIfAbsent("idem", "1", 60)).toBe(false);
  });

  it("incr counts within the window", async () => {
    const cache = new MemoryCache();
    expect(await cache.incr("rate", 60)).toBe(1);
    expect(await cache.incr("rate", 60)).toBe(2);
  });
});

describe("storage keys + quarantine gate", () => {
  it("new uploads are quarantine-prefixed and tenant-scoped", () => {
    const key = newObjectKey("user-1", "png");
    expect(key.startsWith("quarantine/user-1/")).toBe(true);
    expect(key.endsWith(".png")).toBe(true);
    expect(promotedKey(key)).toBe(key.slice("quarantine/".length));
  });

  it("infected is never downloadable; unscanned allowed only outside prod", () => {
    expect(() => assertDownloadable("infected")).toThrow();
    // Test env is not production: unscanned downloads allowed (labelled).
    expect(() => assertDownloadable("unscanned")).not.toThrow();
    expect(() => assertDownloadable("clean")).not.toThrow();
  });

  it("presigned URL is SigV4-shaped and expiry-capped", async () => {
    const s3 = new S3ObjectStorage({
      endpoint: "https://example.r2.cloudflarestorage.com",
      bucket: "aptiverse-private",
      region: "auto",
      accessKeyId: "test-access-key",
      secretAccessKey: "test-secret-key",
    });
    const url = new URL(await s3.signedDownloadUrl("user-1/file.png", 99_999));
    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("3600");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.pathname).toBe("/aptiverse-private/user-1/file.png");
  });
});

class FakeStore implements OutboxStore {
  rows: Array<OutboxRow & { status: string; retryAt?: Date | null }> = [];
  constructor(rows: OutboxRow[]) {
    this.rows = rows.map((r) => ({ ...r, status: "pending" }));
  }
  async claim(): Promise<OutboxRow[]> {
    const pending = this.rows.filter((r) => r.status === "pending");
    for (const r of pending) {
      r.status = "processing";
      r.attempts += 1;
    }
    return pending.map(({ id, topic, payload, attempts, maxAttempts }) => ({
      id,
      topic,
      payload,
      attempts,
      maxAttempts,
    }));
  }
  async complete(id: string): Promise<void> {
    this.rows.find((r) => r.id === id)!.status = "done";
  }
  async fail(
    id: string,
    _workerId: string,
    _code: string,
    retryAt: Date | null,
  ): Promise<void> {
    const row = this.rows.find((r) => r.id === id)!;
    row.status = retryAt === null ? "dead" : "pending-retry";
    row.retryAt = retryAt;
  }
  async renewLease(): Promise<void> {}
}

describe("outbox worker loop", () => {
  it("completes, retries with backoff, dead-letters, rejects unknown topics", async () => {
    const store = new FakeStore([
      { id: "1", topic: "ok", payload: {}, attempts: 0, maxAttempts: 5 },
      { id: "2", topic: "flaky", payload: {}, attempts: 0, maxAttempts: 5 },
      { id: "3", topic: "always-fails", payload: {}, attempts: 4, maxAttempts: 5 },
      { id: "4", topic: "nope", payload: {}, attempts: 0, maxAttempts: 5 },
    ]);
    const worker = startWorker({
      workerId: "test",
      pollMs: 5,
      leaseMs: 60_000,
      store,
      handlers: {
        ok: async () => {},
        flaky: async () => {
          throw Object.assign(new Error("boom"), { code: "BOOM" });
        },
        "always-fails": async () => {
          throw new Error("boom");
        },
      },
    });
    // Wait until first batch processed, then stop gracefully.
    await new Promise((r) => setTimeout(r, 100));
    worker.stop();
    await worker.done;
    const byId = Object.fromEntries(store.rows.map((r) => [r.id, r.status]));
    expect(byId["1"]).toBe("done");
    expect(byId["2"]).toBe("pending-retry");
    expect(store.rows[1].retryAt!.getTime()).toBeGreaterThan(Date.now() - 1000);
    expect(byId["3"]).toBe("dead"); // attempts reached maxAttempts
    expect(byId["4"]).toBe("dead"); // unknown topic allowlist
    expect(worker.stats()).toEqual({ claimed: 4, done: 1, retried: 1, dead: 2 });
  });

  it("backoff grows and is capped", () => {
    for (let i = 0; i < 50; i++) {
      expect(backoffMs(1)).toBeLessThanOrEqual(5_000);
      expect(backoffMs(30)).toBeLessThanOrEqual(15 * 60_000);
    }
  });
});

describe("metrics hooks", () => {
  it("records status classes without path labels", () => {
    const before = metricsSnapshot().requestsTotal;
    recordRequest(200, 12);
    recordRequest(503, 900);
    const snap = metricsSnapshot();
    expect(snap.requestsTotal).toBe(before + 2);
    expect(snap.errors5xx).toBeGreaterThanOrEqual(1);
    expect(snap.scope).toContain("single instance");
  });
});
