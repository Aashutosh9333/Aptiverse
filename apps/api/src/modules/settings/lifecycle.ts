import { db } from "../../lib/db.js";
import { logger } from "../../shared/logger.js";
import { deleteExportFile } from "./export.js";

// B08 account lifecycle processing. Deactivation/deletion requests are
// state transitions in routes.ts; this module is the retention processor
// for due deletions. It is invoked by an operator/admin endpoint or a
// scheduled job in deployment (no in-process scheduler is claimed).
// Per-entity policy (docs/backend/B08/retention-policy.md):
//   DELETE: sessions, accounts(OAuth/password), two-factor, preferences,
//     profile, portfolio, notes, collections, saved items, goals,
//     progress, notifications, search history, exports, blocks, media rows
//   ANONYMIZE: user row (tombstone), messages sent (body cleared),
//     applications (PII cleared, status retained for org records),
//     reviews/evidence linkage (reviewer name cleared)
//   RETAIN: moderation reports/audit (actor ids nulled by FK), org
//     records, application status history, recruitment audit
//   TRANSFER: sole-owner organizations transfer to the earliest remaining
//     admin/member; ownerless orgs with no members are suspended.
// Retry-safe: each step is idempotent; state flips to deleted last.

export async function processDueDeletions(limit = 20): Promise<{
  processed: string[];
  failed: string[];
}> {
  const due = await db.accountLifecycle.findMany({
    where: {
      state: "deletion_pending",
      deletionScheduledAt: { lte: new Date() },
    },
    take: limit,
    select: { userId: true },
  });
  const processed: string[] = [];
  const failed: string[] = [];
  for (const { userId } of due) {
    try {
      await deleteAccountData(userId);
      processed.push(userId);
    } catch (err) {
      logger.error("account deletion processing failed", { userId, err });
      failed.push(userId);
    }
  }
  return { processed, failed };
}

export async function deleteAccountData(userId: string): Promise<void> {
  // Exports first (files + rows).
  const exports = await db.dataExportRequest.findMany({
    where: { userId },
    select: { storageKey: true },
  });
  for (const e of exports) await deleteExportFile(e.storageKey);

  // Organization ownership transfer / suspension.
  const ownedMemberships = await db.organizationMember.findMany({
    where: { userId, role: "owner", status: "active" },
    select: { organizationId: true },
  });
  for (const { organizationId } of ownedMemberships) {
    const others = await db.organizationMember.findMany({
      where: { organizationId, userId: { not: userId }, status: "active" },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true },
    });
    const successor =
      others.find((m) => m.role === "admin") ?? others[0];
    if (successor) {
      await db.organizationMember.update({
        where: { id: successor.id },
        data: { role: "owner" },
      });
    } else {
      await db.organization.update({
        where: { id: organizationId },
        data: { status: "suspended" },
      });
    }
  }

  await db.$transaction(async (tx) => {
    // Anonymize shared records that other parties legitimately retain.
    await tx.message.updateMany({
      where: { senderId: userId },
      data: { body: "", deletedAt: new Date(), deletionScope: "everyone" },
    });
    await tx.jobApplication.updateMany({
      where: { candidateId: userId },
      data: { fullName: "", email: "", phone: "", location: "" },
    });
    // Delete personal data (explicit, no blind cascade reliance).
    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.twoFactor.deleteMany({ where: { userId } });
    await tx.dataExportRequest.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.searchHistory.deleteMany({ where: { userId } });
    await tx.note.deleteMany({ where: { userId } });
    await tx.collection.deleteMany({ where: { userId } });
    await tx.savedResource.deleteMany({ where: { userId } });
    await tx.learningGoal.deleteMany({ where: { userId } });
    await tx.topicProgress.deleteMany({ where: { userId } });
    await tx.enrollment.deleteMany({ where: { userId } });
    await tx.lessonBookmark.deleteMany({ where: { userId } });
    await tx.quizAttempt.deleteMany({ where: { userId } });
    await tx.userAchievement.deleteMany({ where: { userId } });
    await tx.learningActivity.deleteMany({ where: { userId } });
    await tx.savedJob.deleteMany({ where: { userId } });
    await tx.jobAlert.deleteMany({ where: { userId } });
    await tx.savedProject.deleteMany({ where: { userId } });
    await tx.projectEnrollment.deleteMany({ where: { userId } });
    await tx.userBlock.deleteMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    });
    await tx.messagingPreference.deleteMany({ where: { userId } });
    await tx.conversationParticipant.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "LEFT", leftAt: new Date() },
    });
    await tx.organizationMember.deleteMany({ where: { userId } });
    await tx.educationRecord.deleteMany({ where: { userId } });
    await tx.experienceRecord.deleteMany({ where: { userId } });
    await tx.certificationRecord.deleteMany({ where: { userId } });
    await tx.socialLink.deleteMany({ where: { userId } });
    await tx.mediaAsset.deleteMany({ where: { userId } });
    await tx.portfolio.deleteMany({ where: { userId } });
    await tx.userProfile.deleteMany({ where: { userId } });
    await tx.userPreference.deleteMany({ where: { userId } });
    await tx.privacyPreference.deleteMany({ where: { userId } });
    await tx.notificationPreference.deleteMany({ where: { userId } });
    await tx.notificationSchedule.deleteMany({ where: { userId } });
    await tx.developerPreference.deleteMany({ where: { userId } });
    await tx.learningPreference.deleteMany({ where: { userId } });
    await tx.careerPreference.deleteMany({ where: { userId } });
    // Tombstone the user row so retained FK records stay coherent.
    await tx.user.update({
      where: { id: userId },
      data: {
        name: "Deleted user",
        email: `deleted-${userId}@deleted.invalid`,
        emailVerified: false,
        image: null,
        twoFactorEnabled: false,
      },
    });
    await tx.accountLifecycle.update({
      where: { userId },
      data: { state: "deleted", processedAt: new Date(), reason: null },
    });
  });
}
