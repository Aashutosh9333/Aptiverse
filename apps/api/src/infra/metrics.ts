// B18 phase 18 — minimal in-process metrics hooks.
//
// Deliberately dependency-free: counters + coarse latency buckets held in
// memory, reset on restart, per-instance. This is NOT a metrics system —
// there is no Prometheus/OTLP exporter, no alerting and no SLO burn-rate
// computation until an observability provider is provisioned (gated,
// phase-18 doc). What it gives today: an honest snapshot for the admin
// health view and a single seam (recordRequest) to wire an exporter to.
//
// Cardinality discipline: labels are method + status class only. Paths,
// user ids and tenant ids are NEVER metric labels.

const DURATION_BUCKETS_MS = [10, 50, 100, 250, 500, 1000, 2500, 5000] as const;

interface MetricsState {
  startedAt: string;
  requestsTotal: number;
  byStatusClass: Record<string, number>;
  durationBuckets: Record<string, number>;
  durationSumMs: number;
  errors5xx: number;
}

const state: MetricsState = {
  startedAt: new Date().toISOString(),
  requestsTotal: 0,
  byStatusClass: {},
  durationBuckets: {},
  durationSumMs: 0,
  errors5xx: 0,
};

export function recordRequest(status: number, durationMs: number): void {
  state.requestsTotal += 1;
  const cls = `${Math.floor(status / 100)}xx`;
  state.byStatusClass[cls] = (state.byStatusClass[cls] ?? 0) + 1;
  if (status >= 500) state.errors5xx += 1;
  state.durationSumMs += durationMs;
  const bucket =
    DURATION_BUCKETS_MS.find((b) => durationMs <= b)?.toString() ?? "+Inf";
  state.durationBuckets[bucket] = (state.durationBuckets[bucket] ?? 0) + 1;
}

export interface MetricsSnapshot extends MetricsState {
  uptimeSeconds: number;
  meanDurationMs: number | null;
  /** Share of 5xx since process start; null before any request. */
  errorRate5xx: number | null;
  scope: string;
}

export function metricsSnapshot(): MetricsSnapshot {
  return {
    ...state,
    byStatusClass: { ...state.byStatusClass },
    durationBuckets: { ...state.durationBuckets },
    uptimeSeconds: Math.round(process.uptime()),
    meanDurationMs:
      state.requestsTotal > 0
        ? Math.round((state.durationSumMs / state.requestsTotal) * 10) / 10
        : null,
    errorRate5xx:
      state.requestsTotal > 0
        ? state.errors5xx / state.requestsTotal
        : null,
    scope: "in-process since restart, single instance; no exporter configured",
  };
}
