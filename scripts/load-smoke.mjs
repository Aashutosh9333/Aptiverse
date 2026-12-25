#!/usr/bin/env node
// B18 phase 18 — bounded local smoke load (no k6 needed). Hammers only
// the health probes with a hard request cap; this is a sanity check that
// the process stays responsive, NOT a capacity/load test result.
// Usage: node scripts/load-smoke.mjs [baseUrl] [totalRequests] [concurrency]
const base = process.argv[2] ?? "http://localhost:4000";
const total = Math.min(Number(process.argv[3] ?? 200), 2000);
const concurrency = Math.min(Number(process.argv[4] ?? 10), 50);

let done = 0;
let failed = 0;
const durations = [];

async function worker() {
  while (done < total) {
    done += 1;
    const start = performance.now();
    try {
      const res = await fetch(`${base}/api/v1/health/live`);
      if (!res.ok) failed += 1;
      await res.text();
    } catch {
      failed += 1;
    }
    durations.push(performance.now() - start);
  }
}

const started = performance.now();
await Promise.all(Array.from({ length: concurrency }, worker));
const wallMs = performance.now() - started;
durations.sort((a, b) => a - b);
const pct = (p) => durations[Math.min(durations.length - 1, Math.floor((p / 100) * durations.length))];
console.log(
  JSON.stringify(
    {
      base,
      requests: durations.length,
      concurrency,
      failed,
      wallMs: Math.round(wallMs),
      rps: Math.round((durations.length / wallMs) * 1000),
      p50Ms: Math.round(pct(50) * 10) / 10,
      p95Ms: Math.round(pct(95) * 10) / 10,
      note: "bounded local smoke only; not a capacity claim",
    },
    null,
    2,
  ),
);
process.exit(failed > 0 ? 1 : 0);
