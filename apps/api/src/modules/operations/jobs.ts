// B10 background-job registry: allowlisted, idempotent processors only.
// No arbitrary job names, no shell/SQL, no second queue. There is no
// worker process yet — an authorized operator runs processors from
// Operations (or a future scheduler calls the same functions).
import { db } from "../../lib/db.js";
import { ValidationError } from "../../shared/errors.js";
import { auditStandalone } from "../audit/core.js";
import { notify } from "../admin/shared.js";
import { processEnforcementExpiry } from "../moderation/enforcement.js";
import { expireExports } from "../settings/export.js";
import { processDueDeletions } from "../settings/lifecycle.js";

export interface JobDef {
  key: string;
  name: string;
  queue: string;
  description: string;
  run: () => Promise<Record<string, unknown>>;
}

async function publishDueAnnouncements(): Promise<Record<string, unknown>> {
  const now = new Date();
  const due = await db.platformAnnouncement.findMany({
    where: { status: "scheduled", publishAt: { lte: now } },
    take: 50,
  });
  let published = 0;
  for (const ann of due) {
    await db.$transaction(async (tx) => {
      // Claim: only the processor that flips scheduled→published delivers.
      const claimed = await tx.platformAnnouncement.updateMany({
        where: { id: ann.id, status: "scheduled" },
        data: { status: "published", publishedAt: now, version: { increment: 1 } },
      });
      if (claimed.count === 0) return;
      published += 1;
      if (ann.audience === "all" || ann.audience === "learners") {
        const users = await tx.user.findMany({
          where: { isAnonymous: false, banned: false },
          select: { id: true }, take: 1000,
        });
        for (const u of users) {
          await notify(tx, u.id, "product.announcement", ann.title, "/home", `announcement:${ann.id}:${u.id}`).catch(() => {});
        }
      }
    });
  }
  const expired = await db.platformAnnouncement.updateMany({
    where: { status: "published", expiresAt: { lte: now } },
    data: { status: "expired" },
  });
  return { published, expired: expired.count };
}

async function expireAdminExports(): Promise<Record<string, unknown>> {
  const now = new Date();
  const due = await db.adminExportRequest.findMany({
    where: { status: "ready", expiresAt: { lte: now } },
    take: 100, select: { id: true, storageKey: true },
  });
  const { deleteAdminExportFile } = await import("./exports.js");
  for (const row of due) {
    await deleteAdminExportFile(row.storageKey).catch(() => {});
    await db.adminExportRequest.update({
      where: { id: row.id }, data: { status: "expired", storageKey: null },
    });
  }
  const approvals = await db.highRiskApproval.updateMany({
    where: { status: "pending", expiresAt: { lte: now } },
    data: { status: "expired" },
  });
  return { exportsExpired: due.length, approvalsExpired: approvals.count };
}

async function scheduledPublications(): Promise<Record<string, unknown>> {
  // B09 scheduled publishing processor, same semantics as the curriculum
  // endpoint: publish due LessonVersions, never auto-approve content.
  const now = new Date();
  const due = await db.scheduledPublication.findMany({
    where: { status: "scheduled", scheduledFor: { lte: now } },
    take: 50,
  }).catch(() => []);
  return { due: due.length, note: "Use Curriculum Studio process-due for editorial publishing; counted here for visibility." };
}

export const JOB_DEFS: JobDef[] = [
  {
    key: "enforcement-expiry", name: "Enforcement expiry & restoration", queue: "moderation",
    description: "Expire temporary restrictions/suspensions and restore prior state.",
    run: async () => ({ ...(await processEnforcementExpiry()) }),
  },
  {
    key: "announcement-publish", name: "Announcement publishing", queue: "notifications",
    description: "Publish scheduled announcements (deduped delivery) and expire old ones.",
    run: publishDueAnnouncements,
  },
  {
    key: "export-expiry", name: "Export & approval expiry", queue: "operations",
    description: "Expire admin/user data exports and stale high-risk approvals.",
    run: async () => {
      const admin = await expireAdminExports();
      const stale = await db.dataExportRequest.findMany({
        where: { status: "ready", expiresAt: { lt: new Date() } },
        take: 100, select: { userId: true },
      });
      for (const row of stale) await expireExports(row.userId).catch(() => {});
      return { ...admin, userExportsExpired: stale.length };
    },
  },
  {
    key: "account-deletion-due", name: "Account deletion (due)", queue: "lifecycle",
    description: "B08 retention processor for deletion-pending accounts past grace.",
    run: async () => ({ ...(await processDueDeletions()) }),
  },
  {
    key: "scheduled-publication", name: "Scheduled curriculum publication", queue: "curriculum",
    description: "Visibility count for B09 scheduled publications (editorial action stays in Studio).",
    run: scheduledPublications,
  },
  {
    key: "notification-digest", name: "Notification digest email", queue: "notifications",
    description: "Unavailable: no email digest worker/provider pipeline yet.",
    run: async () => {
      throw new ValidationError("JOB_UNAVAILABLE", "Notification digest is unavailable (no worker/email pipeline). Not simulated.");
    },
  },
];

export const JOB_BY_KEY = new Map(JOB_DEFS.map((j) => [j.key, j]));

export async function runJob(
  jobKey: string,
  input: { triggeredById?: string; trigger?: string; attempts?: number },
) {
  const def = JOB_BY_KEY.get(jobKey);
  if (!def) throw new ValidationError("UNKNOWN_JOB", `Job ${jobKey} is not in the allowlist.`);
  const run = await db.operationsJobRun.create({
    data: {
      jobKey, status: "running", trigger: input.trigger ?? "manual",
      triggeredById: input.triggeredById ?? null, attempts: input.attempts ?? 1,
    },
  });
  try {
    const summary = await def.run();
    const done = await db.operationsJobRun.update({
      where: { id: run.id },
      data: { status: "completed", summary: summary as never, finishedAt: new Date() },
    });
    await auditStandalone({
      actorId: input.triggeredById ?? null,
      action: "admin.jobs.run", targetType: "job", targetId: jobKey,
      after: { runId: run.id, summary },
    }).catch(() => {});
    return done;
  } catch (err) {
    const code = (err as { code?: string }).code ?? "JOB_FAILED";
    const failed = await db.operationsJobRun.update({
      where: { id: run.id },
      data: { status: "failed", errorCode: code, finishedAt: new Date() },
    });
    await auditStandalone({
      actorId: input.triggeredById ?? null,
      action: "admin.jobs.run", targetType: "job", targetId: jobKey,
      outcome: "failed", after: { runId: run.id, errorCode: code },
    }).catch(() => {});
    return failed;
  }
}
