// B10 system health: real, bounded probes only. Unavailable components
// are labelled unavailable — no fabricated uptime, latency history or
// worker fleet. There is no background worker yet (operator-processed).
import { access, constants } from "node:fs/promises";
import { join } from "node:path";
import { authConfigured, emailConfigured, env, githubConfigured, googleConfigured } from "../../config/env.js";
import { cacheModeLabel } from "../../infra/cache.js";
import { emailModeLabel } from "../../infra/email.js";
import { metricsSnapshot } from "../../infra/metrics.js";
import { storageModeLabel } from "../../infra/storage.js";
import { db } from "../../lib/db.js";

export interface ServiceHealth {
  id: string;
  name: string;
  status: "operational" | "degraded" | "unavailable" | "not_configured";
  detail: string;
  detailLabel: string;
  latencyMs: number | null;
  checkedAt: string;
}

const startedAt = new Date();

async function probe(fn: () => Promise<void>): Promise<{ ok: boolean; ms: number }> {
  const t0 = Date.now();
  try {
    await fn();
    return { ok: true, ms: Date.now() - t0 };
  } catch {
    return { ok: false, ms: Date.now() - t0 };
  }
}

export async function systemHealth(): Promise<{
  services: ServiceHealth[];
  process: { uptimeSeconds: number; startedAt: string; nodeEnv: string; appEnv: string; release: string | null; metrics: ReturnType<typeof metricsSnapshot> };
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();
  const dbProbe = await probe(async () => {
    await db.$queryRaw`SELECT 1`;
  });
  const storageDir = env.MEDIA_STORAGE_DIR ?? join(process.cwd(), "data", "media");
  const storageProbe = await probe(async () => {
    await access(storageDir, constants.W_OK);
  });
  const services: ServiceHealth[] = [
    {
      id: "api", name: "Express API", status: "operational",
      detail: `up ${Math.round(process.uptime())}s`, detailLabel: "Process uptime",
      latencyMs: null, checkedAt,
    },
    {
      id: "db", name: "PostgreSQL Database",
      status: dbProbe.ok ? "operational" : "unavailable",
      detail: dbProbe.ok ? "SELECT 1 ok" : "probe failed", detailLabel: "Probe",
      latencyMs: dbProbe.ms, checkedAt,
    },
    {
      id: "auth", name: "Authentication Service",
      status: authConfigured ? "operational" : "not_configured",
      detail: authConfigured ? "Better Auth configured" : "DATABASE_URL/BETTER_AUTH_SECRET missing",
      detailLabel: "Better Auth", latencyMs: null, checkedAt,
    },
    {
      id: "storage", name: "File Storage",
      status: storageProbe.ok ? "operational" : "degraded",
      detail: `${storageModeLabel()}${env.STORAGE_DRIVER === "local" ? (storageProbe.ok ? "; media dir writable" : "; media dir not writable") : ""}`,
      detailLabel: "Storage adapter", latencyMs: storageProbe.ms, checkedAt,
    },
    {
      id: "workers", name: "Background Job Workers",
      status: env.WORKER_ENABLED ? "degraded" : "unavailable",
      detail: env.WORKER_ENABLED
        ? "WORKER_ENABLED=true on this process config; worker runs as a separate process (src/worker.ts) — this probe cannot verify it is alive"
        : "Worker not enabled; outbox rows stay pending and jobs are operator-processed from Operations",
      detailLabel: "Workers", latencyMs: null, checkedAt,
    },
    {
      id: "cache", name: "Cache / Ephemeral State",
      status: env.REDIS_URL ? "operational" : "degraded",
      detail: cacheModeLabel(),
      detailLabel: "Adapter", latencyMs: null, checkedAt,
    },
    {
      id: "socket", name: "Realtime (Socket.IO)", status: "operational",
      detail: "In-process with API (single instance)", detailLabel: "Transport",
      latencyMs: null, checkedAt,
    },
    {
      id: "email", name: "Email Delivery",
      status: emailConfigured ? "operational" : "not_configured",
      detail: emailModeLabel(),
      detailLabel: "Provider", latencyMs: null, checkedAt,
    },
    {
      id: "oauth", name: "OAuth Providers",
      status: googleConfigured || githubConfigured ? "operational" : "not_configured",
      detail: `Google ${googleConfigured ? "on" : "off"} · GitHub ${githubConfigured ? "on" : "off"}`,
      detailLabel: "Providers", latencyMs: null, checkedAt,
    },
    {
      id: "search", name: "Search (PostgreSQL FTS)",
      status: dbProbe.ok ? "operational" : "unavailable",
      detail: "tsvector indexes in PostgreSQL", detailLabel: "Engine",
      latencyMs: dbProbe.ms, checkedAt,
    },
    {
      id: "ai", name: "AI Gateway", status: "unavailable",
      detail: "No AI provider until B17; template simulation only",
      detailLabel: "Provider", latencyMs: null, checkedAt,
    },
  ];
  return {
    services,
    process: {
      uptimeSeconds: Math.round(process.uptime()),
      startedAt: startedAt.toISOString(),
      nodeEnv: env.NODE_ENV,
      appEnv: env.APP_ENV,
      release: env.APP_RELEASE ?? null,
      metrics: metricsSnapshot(),
    },
    checkedAt,
  };
}
