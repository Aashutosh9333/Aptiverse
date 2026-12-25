// B18 phase 18 — k6 load script (NOT run in B18 sandbox: no k6 binary,
// no deployed target). Run against staging only, never production:
//   k6 run -e BASE_URL=https://staging.example tests/load/health-and-reads.js
// Thresholds are pilot targets to validate, not measured results.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://localhost:4000";

export const options = {
  scenarios: {
    smoke: {
      executor: "constant-vus",
      vus: 5,
      duration: "1m",
    },
    ramp: {
      executor: "ramping-vus",
      startTime: "1m",
      startVUs: 0,
      stages: [
        { duration: "2m", target: 25 },
        { duration: "3m", target: 50 },
        { duration: "1m", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{endpoint:health}": ["p(95)<200"],
    "http_req_duration{endpoint:ready}": ["p(95)<500"],
  },
};

export default function () {
  const live = http.get(`${BASE}/api/v1/health/live`, {
    tags: { endpoint: "health" },
  });
  check(live, { "live 200": (r) => r.status === 200 });

  const ready = http.get(`${BASE}/api/v1/health/ready`, {
    tags: { endpoint: "ready" },
  });
  check(ready, { "ready 200": (r) => r.status === 200 });

  sleep(1);
}
