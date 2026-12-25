import { execSync } from "node:child_process";
import { afterAll, describe, expect, it } from "vitest";
import { assertTestDatabase } from "../../packages/database/src/index";
import {
  disconnectPrisma,
  prisma,
  repoRoot,
  testDatabaseUrl,
} from "./helpers";

// Seed idempotency: global setup already seeded twice; running the seed
// again must not change catalogue counts (all writes are upserts).

async function catalogueCounts() {
  const db = prisma();
  const [paths, topics, resources, tasks] = await Promise.all([
    db.learningPath.count(),
    db.topic.count(),
    db.resource.count(),
    db.contributionTask.count(),
  ]);
  return { paths, topics, resources, tasks };
}

describe("seed idempotency", () => {
  afterAll(async () => {
    await disconnectPrisma();
  });

  it("re-running the seed does not duplicate catalogue rows", async () => {
    const databaseUrl = testDatabaseUrl();
    assertTestDatabase(databaseUrl, "seed idempotency test");

    const before = await catalogueCounts();
    expect(before.paths).toBeGreaterThanOrEqual(4);
    expect(before.topics).toBeGreaterThanOrEqual(5);
    expect(before.resources).toBeGreaterThanOrEqual(12);
    expect(before.tasks).toBeGreaterThanOrEqual(5);

    const env: NodeJS.ProcessEnv = {
      ...process.env,
      DATABASE_URL: databaseUrl,
      SEED_DEMO_ACCOUNTS: "false",
    };
    execSync("pnpm --filter @aptiverse/api exec tsx prisma/seed.ts", {
      cwd: repoRoot,
      env,
      stdio: "inherit",
      timeout: 120_000,
    });

    const after = await catalogueCounts();
    expect(after).toEqual(before);
  });
});
