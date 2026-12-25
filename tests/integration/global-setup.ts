import { execSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { assertTestDatabase } from "../../packages/database/src/index";
import { repoRoot, testDatabaseUrl } from "./helpers";
import { startProviderFixtures } from "./provider-fixtures";

// Integration global setup (B00 slice D):
// 1. Require TEST_DATABASE_URL and refuse non-test databases.
// 2. `prisma migrate deploy` + seed TWICE against the test DB (the second
//    seed proves idempotency at boot; counts are asserted in seed.test.ts).
// 3. Start the real API as a subprocess (tsx apps/api/src/server.ts):
//    - main instance on :4021 with generous rate limits,
//    - rate-limit instance on :4022 with RATE_LIMIT_AUTH_MAX=3 so the 429
//      contract can be tested with 4 cheap sign-in attempts.
// Both are killed on teardown. Nothing here touches the dev database.

const MAIN_PORT = 4021;
const RATE_LIMIT_PORT = 4022;
// B13 deterministic research-provider fixtures (Crossref/OpenAlex/
// arXiv/Semantic Scholar shapes); the main API points at them via the
// *_API_BASE_URL overrides so tests never touch live providers.
const PROVIDER_FIXTURE_PORT = 4023;

function engineEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of [
    "PRISMA_SCHEMA_ENGINE_BINARY",
    "PRISMA_QUERY_ENGINE_LIBRARY",
    "CHECKPOINT_DISABLE",
  ]) {
    if (process.env[key]) out[key] = process.env[key] as string;
  }
  return out;
}

function run(command: string, env: NodeJS.ProcessEnv): void {
  execSync(command, {
    cwd: repoRoot,
    env,
    stdio: "inherit",
    timeout: 180_000,
  });
}

function tsxBinary(): string {
  const candidates = [
    path.join(repoRoot, "apps/api/node_modules/.bin/tsx"),
    path.join(repoRoot, "node_modules/.bin/tsx"),
  ];
  const found = candidates.find((c) => existsSync(c));
  if (!found) {
    throw new Error(
      "tsx binary not found (looked in apps/api and root node_modules/.bin). Run pnpm install first.",
    );
  }
  return found;
}

async function waitForHealth(port: number, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + 60_000;
  let lastError = "";
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `API subprocess on :${port} exited early with code ${child.exitCode}.`,
      );
    }
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
      if (res.ok) return;
      lastError = `HTTP ${res.status}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(
    `API subprocess on :${port} did not become healthy in 60s (${lastError}).`,
  );
}

function startApi(
  port: number,
  databaseUrl: string,
  extraEnv: Record<string, string>,
): ChildProcess {
  const child = spawn(tsxBinary(), ["src/server.ts"], {
    cwd: path.join(repoRoot, "apps/api"),
    env: {
      ...process.env,
      ...engineEnv(),
      NODE_ENV: "test",
      PORT: String(port),
      DATABASE_URL: databaseUrl,
      BETTER_AUTH_SECRET: "test-secret-32chars-minimum-xxxx",
      BETTER_AUTH_URL: "http://localhost:3000",
      WEB_ORIGIN: "http://localhost:3000",
      LOG_LEVEL: "warn",
      SEED_DEMO_ACCOUNTS: "false",
      MEDIA_STORAGE_DIR: "/tmp/aptiverse-test-media",
      ...extraEnv,
    },
    stdio: ["ignore", "inherit", "inherit"],
    detached: true,
  });
  return child;
}

function stopApi(child: ChildProcess | undefined): void {
  if (!child || child.exitCode !== null || !child.pid) return;
  try {
    // Kill the whole process group (tsx spawns the server as a child).
    process.kill(-child.pid, "SIGTERM");
  } catch {
    try {
      child.kill("SIGTERM");
    } catch {
      /* already gone */
    }
  }
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  const databaseUrl = testDatabaseUrl();
  // Hard guard: never migrate/seed anything that is not a test database.
  assertTestDatabase(databaseUrl, "integration test setup");

  const dbEnv: NodeJS.ProcessEnv = {
    ...process.env,
    ...engineEnv(),
    DATABASE_URL: databaseUrl,
    SEED_DEMO_ACCOUNTS: "false",
  };

  console.log("[integration] prisma migrate deploy (test DB)…");
  run("pnpm --filter @aptiverse/api exec prisma migrate deploy", dbEnv);
  console.log("[integration] seeding test DB (1/2)…");
  run("pnpm --filter @aptiverse/api exec tsx prisma/seed.ts", dbEnv);
  console.log("[integration] seeding test DB (2/2, idempotency)…");
  run("pnpm --filter @aptiverse/api exec tsx prisma/seed.ts", dbEnv);

  process.env.INTEGRATION_API_BASE = `http://127.0.0.1:${MAIN_PORT}`;
  process.env.INTEGRATION_RATE_LIMIT_API_BASE = `http://127.0.0.1:${RATE_LIMIT_PORT}`;

  const providerFixtures = await startProviderFixtures(PROVIDER_FIXTURE_PORT);
  const fixtureBase = `http://127.0.0.1:${PROVIDER_FIXTURE_PORT}`;
  const main = startApi(MAIN_PORT, databaseUrl, {
    RATE_LIMIT_GENERAL_MAX: "10000",
    RATE_LIMIT_AUTH_MAX: "1000",
    RATE_LIMIT_SENSITIVE_MAX: "1000",
    CROSSREF_API_BASE_URL: fixtureBase,
    OPENALEX_API_BASE_URL: fixtureBase,
    ARXIV_API_BASE_URL: fixtureBase,
    SEMANTIC_SCHOLAR_API_BASE_URL: fixtureBase,
    CROSSREF_MAILTO: "integration@example.org",
  });
  const rateLimited = startApi(RATE_LIMIT_PORT, databaseUrl, {
    RATE_LIMIT_GENERAL_MAX: "10000",
    // 3 auth attempts per window: the 4th sign-in must be 429.
    RATE_LIMIT_AUTH_MAX: "3",
    RATE_LIMIT_AUTH_WINDOW_MS: "60000",
    RATE_LIMIT_SENSITIVE_MAX: "1000",
  });

  try {
    await waitForHealth(MAIN_PORT, main);
    await waitForHealth(RATE_LIMIT_PORT, rateLimited);
  } catch (err) {
    stopApi(main);
    stopApi(rateLimited);
    throw err;
  }
  console.log(
    `[integration] API up on :${MAIN_PORT} (main) and :${RATE_LIMIT_PORT} (rate-limit)`,
  );

  return async () => {
    stopApi(main);
    stopApi(rateLimited);
    providerFixtures.close();
    // Give graceful shutdown a moment; vitest exits regardless.
    await new Promise((r) => setTimeout(r, 500));
  };
}
