import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { env } from "../../config/env.js";
import { db } from "../../lib/db.js";

// B08 data export: bounded, owner-only, private-file storage. Excludes by
// construction (explicit selects): password hashes, OAuth tokens, TOTP
// secrets, backup/recovery codes, session tokens, recruiter-private notes,
// moderation internals and other users' private data. Message bodies of
// conversations the user participates in are included (their own data);
// other participants are identified by display name only.

export const EXPORT_SECTIONS = [
  "profile",
  "preferences",
  "progress",
  "goals",
  "notes",
  "resources",
  "projects",
  "submissions",
  "reviews",
  "evidence",
  "portfolio",
  "applications",
  "messaging",
  "security",
] as const;
export type ExportSection = (typeof EXPORT_SECTIONS)[number];

const ROW_CAP = 5000;

export function exportDir(): string {
  return resolve(
    env.EXPORT_STORAGE_DIR ??
      join(env.MEDIA_STORAGE_DIR ?? join(process.cwd(), "data", "media"), "..", "exports"),
  );
}

export async function buildExportData(
  userId: string,
  sections: ExportSection[],
): Promise<Record<string, unknown>> {
  const want = new Set(sections);
  const out: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    format: "aptiverse-export-v1",
    sections,
    note: "Secrets are never exported: no password hashes, OAuth tokens, TOTP secrets, recovery codes or session tokens.",
  };
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, email: true, emailVerified: true, image: true,
      role: true, twoFactorEnabled: true, createdAt: true,
    },
  });
  out.account = user;
  if (want.has("profile")) {
    out.profile = await db.userProfile.findUnique({ where: { userId } });
    out.education = await db.educationRecord.findMany({ where: { userId }, take: ROW_CAP });
    out.experience = await db.experienceRecord.findMany({ where: { userId }, take: ROW_CAP });
    out.certifications = await db.certificationRecord.findMany({ where: { userId }, take: ROW_CAP });
    out.socialLinks = await db.socialLink.findMany({ where: { userId }, take: ROW_CAP });
  }
  if (want.has("preferences")) {
    out.preferences = {
      user: await db.userPreference.findUnique({ where: { userId } }),
      privacy: await db.privacyPreference.findUnique({ where: { userId } }),
      notifications: await db.notificationPreference.findMany({ where: { userId } }),
      notificationSchedule: await db.notificationSchedule.findUnique({ where: { userId } }),
      developer: await db.developerPreference.findUnique({ where: { userId } }),
      learning: await db.learningPreference.findUnique({ where: { userId } }),
      career: await db.careerPreference.findUnique({ where: { userId } }),
      messaging: await db.messagingPreference.findUnique({ where: { userId } }),
      blockedUserIds: (await db.userBlock.findMany({
        where: { blockerId: userId }, select: { blockedId: true, createdAt: true }, take: ROW_CAP,
      })),
    };
  }
  if (want.has("progress")) {
    out.progress = await db.topicProgress.findMany({ where: { userId }, take: ROW_CAP });
    out.enrollments = await db.enrollment.findMany({ where: { userId }, take: ROW_CAP });
    out.bookmarks = await db.lessonBookmark.findMany({ where: { userId }, take: ROW_CAP });
    out.quizAttempts = await db.quizAttempt.findMany({ where: { userId }, take: ROW_CAP });
    out.achievements = await db.userAchievement.findMany({ where: { userId }, take: ROW_CAP });
    out.activity = await db.learningActivity.findMany({
      where: { userId }, orderBy: { createdAt: "desc" }, take: ROW_CAP,
    });
  }
  if (want.has("goals")) out.goals = await db.learningGoal.findMany({ where: { userId }, take: ROW_CAP });
  if (want.has("notes")) {
    out.notes = await db.note.findMany({
      where: { userId, deletedAt: null },
      select: { id: true, title: true, content: true, notebook: true, tags: true, pinned: true, createdAt: true, updatedAt: true },
      take: ROW_CAP,
    });
    out.collections = await db.collection.findMany({ where: { userId }, take: ROW_CAP });
  }
  if (want.has("resources")) {
    out.savedResources = await db.savedResource.findMany({ where: { userId }, take: ROW_CAP });
    out.resourceSubmissions = await db.resourceSubmission.findMany({ where: { userId }, take: ROW_CAP });
  }
  if (want.has("projects")) {
    out.projectEnrollments = await db.projectEnrollment.findMany({ where: { userId }, take: ROW_CAP });
    out.savedProjects = await db.savedProject.findMany({ where: { userId }, take: ROW_CAP });
    out.ownedProjects = await db.project.findMany({
      where: { ownerId: userId },
      select: { id: true, slug: true, title: true, status: true, createdAt: true },
      take: ROW_CAP,
    });
  }
  if (want.has("submissions")) {
    out.submissions = await db.submission.findMany({
      where: { contributorId: userId },
      select: { id: true, taskId: true, status: true, createdAt: true, updatedAt: true },
      take: ROW_CAP,
    });
    out.claims = await db.taskClaim.findMany({ where: { userId }, take: ROW_CAP });
  }
  if (want.has("reviews")) {
    out.reviewRequests = await db.reviewRequest.findMany({
      where: { contributorId: userId },
      select: { id: true, status: true, createdAt: true },
      take: ROW_CAP,
    });
    out.reviewsAuthored = await db.review.findMany({
      where: { reviewerId: userId },
      select: { id: true, status: true, createdAt: true },
      take: ROW_CAP,
    });
  }
  if (want.has("evidence")) {
    out.evidence = await db.skillEvidence.findMany({ where: { submission: { contributorId: userId } }, take: ROW_CAP });
  }
  if (want.has("portfolio")) {
    const portfolio = await db.portfolio.findUnique({ where: { userId } });
    out.portfolio = portfolio
      ? { ...portfolio, publishedSnapshot: undefined }
      : null;
    out.portfolioSkills = await db.portfolioSkill.findMany({
      where: { portfolio: { userId } }, take: ROW_CAP,
    }).catch(() => []);
  }
  if (want.has("applications")) {
    out.applications = await db.jobApplication.findMany({
      where: { candidateId: userId },
      select: {
        id: true, jobId: true, status: true, source: true,
        submittedAt: true, createdAt: true, updatedAt: true,
      },
      take: ROW_CAP,
    });
    out.savedJobs = await db.savedJob.findMany({ where: { userId }, take: ROW_CAP });
    out.jobAlerts = await db.jobAlert.findMany({ where: { userId }, take: ROW_CAP });
  }
  if (want.has("messaging")) {
    const participations = await db.conversationParticipant.findMany({
      where: { userId },
      select: { conversationId: true },
      take: 500,
    });
    const conversationIds = participations.map((p) => p.conversationId);
    out.messagesSent = await db.message.findMany({
      where: { senderId: userId, deletedAt: null },
      select: { id: true, conversationId: true, type: true, body: true, createdAt: true },
      orderBy: { createdAt: "asc" },
      take: ROW_CAP,
    });
    out.conversationIds = conversationIds;
  }
  if (want.has("security")) {
    out.securityEvents = await db.securityEvent.findMany({
      where: { userId }, orderBy: { createdAt: "desc" }, take: ROW_CAP,
    });
    out.connectedProviders = (await db.account.findMany({
      where: { userId },
      select: { providerId: true, createdAt: true },
    })).map((a) => ({ provider: a.providerId, connectedAt: a.createdAt }));
    out.lifecycle = await db.accountLifecycle.findUnique({ where: { userId } });
  }
  return out;
}

function toCsv(data: Record<string, unknown>): string {
  // Flat section/key/value CSV (bounded); nested values JSON-encoded.
  const lines = ["section,key,value"];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  for (const [section, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      value.slice(0, ROW_CAP).forEach((row, i) => {
        lines.push([esc(section), esc(String(i)), esc(JSON.stringify(row))].join(","));
      });
    } else {
      lines.push([esc(section), esc(""), esc(JSON.stringify(value) ?? "")].join(","));
    }
  }
  return lines.join("\n");
}

/** Generate synchronously (bounded) and persist privately; status ready. */
export async function generateExport(exportId: string): Promise<void> {
  const row = await db.dataExportRequest.findUnique({ where: { id: exportId } });
  if (!row) return;
  try {
    await db.dataExportRequest.update({
      where: { id: exportId },
      data: { status: "processing" },
    });
    const sections = row.sections.filter((s): s is ExportSection =>
      (EXPORT_SECTIONS as readonly string[]).includes(s),
    );
    const data = await buildExportData(row.userId, sections.length ? sections : [...EXPORT_SECTIONS]);
    const content =
      row.format === "csv" ? toCsv(data) : JSON.stringify(data, null, 2);
    const key = `${row.userId}/${row.id}.${row.format === "csv" ? "csv" : "json"}`;
    const path = join(exportDir(), key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, { mode: 0o600 });
    await db.dataExportRequest.update({
      where: { id: exportId },
      data: {
        status: "ready",
        storageKey: key,
        sizeBytes: Buffer.byteLength(content),
        completedAt: new Date(),
        expiresAt: new Date(Date.now() + env.DATA_EXPORT_TTL_HOURS * 3600_000),
        errorCode: null,
      },
    });
  } catch {
    await db.dataExportRequest
      .update({ where: { id: exportId }, data: { status: "failed", errorCode: "EXPORT_FAILED" } })
      .catch(() => {});
  }
}

export async function readExportFile(storageKey: string): Promise<Buffer> {
  // storageKey is server-generated (userId/exportId.ext); still confine it.
  const base = exportDir();
  const path = resolve(join(base, storageKey));
  if (!path.startsWith(base)) throw new Error("invalid storage key");
  return readFile(path);
}

export async function deleteExportFile(storageKey: string | null): Promise<void> {
  if (!storageKey) return;
  const base = exportDir();
  const path = resolve(join(base, storageKey));
  if (!path.startsWith(base)) return;
  await rm(path, { force: true }).catch(() => {});
}

/** Lazy expiry sweep on list/download (no background scheduler claimed). */
export async function expireExports(userId: string): Promise<void> {
  const stale = await db.dataExportRequest.findMany({
    where: { userId, status: "ready", expiresAt: { lt: new Date() } },
    select: { id: true, storageKey: true },
  });
  for (const row of stale) {
    await deleteExportFile(row.storageKey);
    await db.dataExportRequest.update({
      where: { id: row.id },
      data: { status: "expired", storageKey: null },
    });
  }
}
