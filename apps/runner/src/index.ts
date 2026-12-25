// B16 execution worker. Separate process from the API: claims QUEUED
// execution jobs from PostgreSQL (lease + heartbeat in service) and
// forwards source to the isolated provider (Judge0/Piston). This
// process NEVER executes untrusted code itself — a separate process
// is not a sandbox; isolation lives in the provider host, which must
// hold no AptiVerse secrets/DB credentials and no docker socket.
// Run: EXECUTION_PROVIDER=judge0 EXECUTION_PROVIDER_URL=... pnpm --filter @aptiverse/runner dev
import { PrismaClient } from "@prisma/client";
// Shared queue logic lives with the practice module (single source).
import { claimNextJob } from "../../api/src/modules/practice/service.js";
import { executionProvider } from "../../api/src/modules/practice/provider.js";

const db = new PrismaClient();
const workerId = `runner-${process.pid}`;
const provider = executionProvider();

async function main() {
  if (!provider.available) {
    console.log(
      `[runner] execution provider unavailable (${provider.name}); ` +
      "worker idling — jobs stay QUEUED, no code is executed locally.",
    );
  } else {
    console.log(`[runner] ${workerId} polling queue via provider=${provider.name}`);
  }
  for (;;) {
    try {
      const worked = provider.available ? await claimNextJob(db, workerId) : false;
      if (!worked) await new Promise((r) => setTimeout(r, 2000));
    } catch (err) {
      console.error("[runner] loop error", err instanceof Error ? err.message : err);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

main().catch((err) => {
  console.error("[runner] fatal", err);
  process.exit(1);
});
