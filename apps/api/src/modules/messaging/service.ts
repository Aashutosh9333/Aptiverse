import { Prisma } from "@prisma/client";
import { db } from "../../lib/db.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  isUniqueViolation,
} from "../../shared/errors.js";
import { isSafeExternalUrl } from "../../shared/security.js";
import { cleanText } from "../jobs/core.js";
import { assertNotRestricted } from "../moderation/enforcement.js";
import {
  requireApplicationAccess,
  requireOrgContext,
} from "../recruitment/core.js";
import {
  localMediaStorage,
  newStorageKey,
  safeFileName,
  validateAttachment,
} from "./attachments.js";
import {
  LIMITS,
  RECRUITMENT_TERMINAL,
  allocateSequence,
  areConnected,
  assertCanSend,
  assertRegistered,
  audit,
  auditTx,
  blockState,
  canInitiateDirect,
  canInvite,
  conversationDto,
  decodeCursor,
  directKey,
  encodeCursor,
  getPreferences,
  isModerator,
  loadConversation,
  messageDto,
  notifyInvitationTx,
  notifyMessageTx,
  previewText,
  receiptSummary,
  requireGroupManager,
  requireParticipant,
  sendBlockedReason,
  systemMessageTx,
  unreadCount,
  unreadFloor,
  userSummaries,
  type Actor,
  type ConversationDto,
  type ConversationRow,
  type MessageDto,
  type ParticipantContext,
  type PresenceView,
} from "./core.js";
import {
  SERVER_EVENTS,
  broadcastToConversation,
  broadcastToUser,
  evictFromConversation,
} from "./events.js";

// B07 messaging service: the single domain implementation behind both
// REST and Socket.IO. Every write persists to PostgreSQL in a
// transaction first; broadcasts happen only after commit. Sends are
// idempotent on (senderId, clientMessageId); history order is the
// per-conversation sequence; receipts are monotonic cursors.

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

export interface SendInput {
  clientMessageId: string;
  type: "TEXT" | "IMAGE" | "FILE" | "LINK";
  body?: string;
  linkUrl?: string;
  replyToId?: string;
  attachmentIds?: string[];
}

function cleanBody(raw: string | undefined): string {
  // Bodies are plain text (markdown-lite rendered client-side as text).
  // HTML is stored as inert text and escaped on render; control chars
  // other than tab/newline are stripped.
  const body = String(raw ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
  if (body.length > LIMITS.bodyMaxChars) {
    throw new ValidationError(
      "MESSAGE_TOO_LONG",
      `Message must be at most ${LIMITS.bodyMaxChars} characters.`,
    );
  }
  return body;
}

async function dtoFor(
  conversation: ConversationRow,
  userId: string,
  presence?: Map<string, PresenceView>,
): Promise<ConversationDto> {
  const me = conversation.participants.find((p) => p.userId === userId);
  if (!me) throw new NotFoundError("CONVERSATION_NOT_FOUND", "Conversation not found.");
  const other = conversation.participants.find((p) => p.userId !== userId);
  const blockedByMe =
    conversation.type === "DIRECT" && other
      ? (await blockState(userId, other.userId)).aBlockedB
      : false;
  return conversationDto(conversation, me, {
    presence,
    blockedByMe,
    withContext: true,
  });
}

async function reloadDto(
  conversationId: string,
  userId: string,
  presence?: Map<string, PresenceView>,
): Promise<ConversationDto> {
  const conversation = await loadConversation(conversationId);
  if (!conversation) {
    throw new NotFoundError("CONVERSATION_NOT_FOUND", "Conversation not found.");
  }
  return dtoFor(conversation, userId, presence);
}

/** Notify every active participant's user room that the list changed. */
async function broadcastConversationUpdated(
  conversationId: string,
  exceptUserId?: string,
) {
  const conversation = await loadConversation(conversationId);
  if (!conversation) return;
  for (const p of conversation.participants) {
    if (p.userId === exceptUserId) continue;
    broadcastToUser(p.userId, SERVER_EVENTS.conversationUpdated, {
      conversationId,
      type: conversation.type,
      lastSequence: conversation.lastSequence,
      lastMessageAt: conversation.lastMessageAt?.toISOString() ?? null,
    });
    broadcastToUser(p.userId, SERVER_EVENTS.unreadUpdated, { conversationId });
  }
}

// ---------- Conversation list / detail ----------

export async function listConversations(
  actor: Actor,
  input: {
    filter?: string;
    type?: string;
    q?: string;
    cursor?: string;
    limit?: number;
  },
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const limit = Math.min(
    LIMITS.conversationPageMax,
    Math.max(1, input.limit ?? 30),
  );
  const filter = input.filter ?? "all";
  if (!["all", "unread", "archived", "pinned"].includes(filter)) {
    throw new ValidationError("INVALID_FILTER", "Unknown conversation filter.");
  }
  const cursor = decodeCursor<{ t: string; id: string }>(input.cursor);
  const participantWhere: Prisma.ConversationParticipantWhereInput = {
    userId: actor.id,
    status: "ACTIVE",
    ...(filter === "archived"
      ? { archivedAt: { not: null } }
      : { archivedAt: null }),
    ...(filter === "pinned" ? { pinnedAt: { not: null } } : {}),
  };
  const rows = await db.conversation.findMany({
    where: {
      participants: { some: participantWhere },
      ...(input.type ? { type: input.type } : {}),
      ...(cursor
        ? {
            OR: [
              { lastMessageAt: { lt: new Date(cursor.t) } },
              {
                lastMessageAt: new Date(cursor.t),
                id: { lt: cursor.id },
              },
              { lastMessageAt: null },
            ],
          }
        : {}),
    },
    include: { participants: { orderBy: { joinedAt: "asc" } } },
    orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
    // Fetch a bounded window; unread/q filtering is applied on DTOs so
    // counts stay truthful without N+1 (see unread batch below).
    take: Math.min(200, limit * 4),
  });

  // Batch unread counts in one grouped query.
  const floors = new Map<string, number>();
  for (const row of rows) {
    const me = row.participants.find((p) => p.userId === actor.id);
    if (me) floors.set(row.id, unreadFloor(me));
  }
  const unreadRows = rows.length
    ? await db.$queryRaw<Array<{ conversationId: string; count: bigint }>>`
        SELECT m."conversationId" AS "conversationId", COUNT(*) AS count
        FROM "Message" m
        JOIN "ConversationParticipant" p
          ON p."conversationId" = m."conversationId" AND p."userId" = ${actor.id}
        WHERE m."conversationId" IN (${Prisma.join(rows.map((r) => r.id))})
          AND m."sequence" > GREATEST(p."readUpToSequence", p."visibleFromSequence", p."hiddenUpToSequence")
          AND (m."senderId" IS NULL OR m."senderId" <> ${actor.id})
          AND m."deletedAt" IS NULL
          AND m."type" <> 'SYSTEM'
        GROUP BY m."conversationId"`
    : [];
  const unreadById = new Map(
    unreadRows.map((r) => [r.conversationId, Number(r.count)]),
  );

  const summaries = await userSummaries(
    rows.flatMap((r) => r.participants.map((p) => p.userId)),
  );
  const q = (input.q ?? "").trim().toLowerCase();
  const items: ConversationDto[] = [];
  for (const row of rows) {
    const me = row.participants.find((p) => p.userId === actor.id);
    if (!me) continue;
    const unread = unreadById.get(row.id) ?? 0;
    if (filter === "unread" && unread === 0) continue;
    const dto = await conversationDto(row, me, {
      summaries,
      presence,
      unread,
      canSend: null,
    });
    if (
      q &&
      !dto.title.toLowerCase().includes(q) &&
      !dto.preview.toLowerCase().includes(q) &&
      !dto.participants.some((p) => p.name.toLowerCase().includes(q))
    ) {
      continue;
    }
    items.push(dto);
    if (items.length >= limit) break;
  }
  const last = items[items.length - 1];
  const nextCursor =
    items.length >= limit && last
      ? encodeCursor({
          t: last.lastMessageAt ?? last.createdAt,
          id: last.id,
        })
      : null;
  return { items, nextCursor };
}

export async function getConversation(
  actor: Actor,
  conversationId: string,
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id);
  return dtoFor(ctx.conversation, actor.id, presence);
}

export async function unreadTotal(actor: Actor): Promise<number> {
  assertRegistered(actor);
  const rows = await db.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*) AS count
    FROM "Message" m
    JOIN "ConversationParticipant" p
      ON p."conversationId" = m."conversationId" AND p."userId" = ${actor.id}
    WHERE p."status" = 'ACTIVE'
      AND p."archivedAt" IS NULL
      AND (p."mutedUntil" IS NULL OR p."mutedUntil" < NOW())
      AND m."sequence" > GREATEST(p."readUpToSequence", p."visibleFromSequence", p."hiddenUpToSequence")
      AND (m."senderId" IS NULL OR m."senderId" <> ${actor.id})
      AND m."deletedAt" IS NULL
      AND m."type" <> 'SYSTEM'`;
  return Number(rows[0]?.count ?? 0);
}

// ---------- Creation ----------

async function createConversationTx(
  tx: Tx,
  input: {
    type: string;
    title?: string;
    description?: string;
    createdById: string;
    directKey?: string;
    projectId?: string;
    reviewId?: string;
    applicationId?: string;
    organizationId?: string;
    jobId?: string;
    participants: Array<{ userId: string; role?: string; visibleFromSequence?: number }>;
    systemEvent?: string;
  },
) {
  const conversation = await tx.conversation.create({
    data: {
      type: input.type,
      title: input.title ?? "",
      description: input.description ?? "",
      createdById: input.createdById,
      directKey: input.directKey ?? null,
      projectId: input.projectId ?? null,
      reviewId: input.reviewId ?? null,
      applicationId: input.applicationId ?? null,
      organizationId: input.organizationId ?? null,
      jobId: input.jobId ?? null,
      participants: {
        create: input.participants.map((p) => ({
          userId: p.userId,
          role: p.role ?? "MEMBER",
          visibleFromSequence: p.visibleFromSequence ?? 0,
        })),
      },
    },
  });
  if (input.systemEvent) {
    await systemMessageTx(tx, conversation.id, input.systemEvent, {
      type: input.type,
    });
  }
  await auditTx(tx, {
    actorId: input.createdById,
    action: "conversation.created",
    conversationId: conversation.id,
    entityType: "conversation",
    entityId: conversation.id,
    metadata: { type: input.type },
  });
  return conversation;
}

export type CreateDirectResult =
  | { outcome: "conversation"; conversation: ConversationDto; created: boolean }
  | { outcome: "request"; invitationId: string };

export async function createDirect(
  actor: Actor,
  toUserId: string,
  initialMessage?: { clientMessageId: string; body: string },
  presence?: Map<string, PresenceView>,
): Promise<CreateDirectResult> {
  assertRegistered(actor);
  const decision = await canInitiateDirect(actor, toUserId);
  if (decision.outcome === "deny") {
    throw new ForbiddenError(decision.code, decision.message);
  }
  if (decision.outcome === "request") {
    const preview = cleanBody(initialMessage?.body).slice(0, LIMITS.previewMaxChars);
    if (!preview) {
      throw new ValidationError(
        "MESSAGE_REQUIRED",
        "Write a first message so they can decide whether to accept.",
      );
    }
    const existing = await db.conversationInvitation.findFirst({
      where: {
        kind: "DIRECT_REQUEST",
        fromUserId: actor.id,
        toUserId,
        status: "PENDING",
      },
    });
    if (existing) return { outcome: "request", invitationId: existing.id };
    try {
      const invitation = await db.$transaction(async (tx) => {
        const created = await tx.conversationInvitation.create({
          data: {
            kind: "DIRECT_REQUEST",
            fromUserId: actor.id,
            toUserId,
            preview,
            expiresAt: new Date(Date.now() + LIMITS.invitationTtlMs),
          },
        });
        await notifyInvitationTx(tx, {
          toUserId,
          fromName: actor.name,
          kind: "DIRECT_REQUEST",
          invitationId: created.id,
        });
        await auditTx(tx, {
          actorId: actor.id,
          action: "invitation.created",
          entityType: "invitation",
          entityId: created.id,
          metadata: { kind: "DIRECT_REQUEST" },
        });
        return created;
      });
      broadcastToUser(toUserId, SERVER_EVENTS.invitationCreated, {
        invitationId: invitation.id,
        kind: "DIRECT_REQUEST",
      });
      broadcastToUser(toUserId, SERVER_EVENTS.notificationCreated, {});
      return { outcome: "request", invitationId: invitation.id };
    } catch (err) {
      if (isUniqueViolation(err)) {
        const raced = await db.conversationInvitation.findFirst({
          where: {
            kind: "DIRECT_REQUEST",
            fromUserId: actor.id,
            toUserId,
            status: "PENDING",
          },
        });
        if (raced) return { outcome: "request", invitationId: raced.id };
      }
      throw err;
    }
  }

  const key = directKey(actor.id, toUserId);
  let created = false;
  let conversationId: string;
  const existing = await db.conversation.findUnique({
    where: { directKey: key },
    select: { id: true },
  });
  if (existing) {
    conversationId = existing.id;
  } else {
    try {
      const conversation = await db.$transaction((tx) =>
        createConversationTx(tx, {
          type: "DIRECT",
          createdById: actor.id,
          directKey: key,
          participants: [{ userId: actor.id }, { userId: toUserId }],
        }),
      );
      conversationId = conversation.id;
      created = true;
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      const raced = await db.conversation.findUniqueOrThrow({
        where: { directKey: key },
        select: { id: true },
      });
      conversationId = raced.id;
    }
  }
  if (initialMessage?.body?.trim()) {
    await sendMessage(actor, conversationId, {
      clientMessageId: initialMessage.clientMessageId,
      type: "TEXT",
      body: initialMessage.body,
    });
  }
  return {
    outcome: "conversation",
    conversation: await reloadDto(conversationId, actor.id, presence),
    created,
  };
}

export async function createGroup(
  actor: Actor,
  input: { title: string; description?: string; participantIds: string[] },
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const title = cleanText(input.title, LIMITS.titleMaxChars);
  if (title.length < 2) {
    throw new ValidationError("TITLE_REQUIRED", "Group name must be at least 2 characters.");
  }
  const inviteeIds = [...new Set(input.participantIds)].filter(
    (id) => id !== actor.id,
  );
  if (inviteeIds.length < 1) {
    throw new ValidationError(
      "PARTICIPANTS_REQUIRED",
      "Invite at least one person to create a group.",
    );
  }
  if (inviteeIds.length > LIMITS.groupInviteBatch) {
    throw new ValidationError(
      "TOO_MANY_INVITEES",
      `Invite at most ${LIMITS.groupInviteBatch} people at a time.`,
    );
  }
  for (const inviteeId of inviteeIds) {
    const check = await canInvite(actor, inviteeId);
    if (!check.allowed) {
      throw new ForbiddenError(
        check.code ?? "MESSAGING_NOT_ALLOWED",
        check.message ?? "A selected person cannot be invited.",
      );
    }
  }
  const conversation = await db.$transaction(async (tx) => {
    const created = await createConversationTx(tx, {
      type: "GROUP",
      title,
      description: cleanText(input.description ?? "", LIMITS.descriptionMaxChars),
      createdById: actor.id,
      participants: [{ userId: actor.id, role: "OWNER" }],
      systemEvent: "conversation.created",
    });
    for (const inviteeId of inviteeIds) {
      const invitation = await tx.conversationInvitation.create({
        data: {
          conversationId: created.id,
          kind: "GROUP_INVITE",
          fromUserId: actor.id,
          toUserId: inviteeId,
          expiresAt: new Date(Date.now() + LIMITS.invitationTtlMs),
        },
      });
      await notifyInvitationTx(tx, {
        toUserId: inviteeId,
        fromName: actor.name,
        kind: "GROUP_INVITE",
        invitationId: invitation.id,
        conversationTitle: title,
      });
    }
    return created;
  });
  for (const inviteeId of inviteeIds) {
    broadcastToUser(inviteeId, SERVER_EVENTS.invitationCreated, {
      conversationId: conversation.id,
      kind: "GROUP_INVITE",
    });
    broadcastToUser(inviteeId, SERVER_EVENTS.notificationCreated, {});
  }
  return reloadDto(conversation.id, actor.id, presence);
}

// ---------- Context conversations (recruitment / review / project) ----------

/**
 * Recruitment conversation for an application (B06 contract): candidate
 * ownership OR org membership + candidates.review scope re-derived via
 * requireApplicationAccess. One conversation per application; hiring
 * team members join as participants when they open it (scope-checked),
 * candidate is a participant from creation. Messages never change
 * application stage; internal notes/evaluations are never copied here.
 */
export async function openApplicationConversation(
  actor: Actor,
  applicationId: string,
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const app = await db.jobApplication.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      candidateId: true,
      status: true,
      source: true,
      job: {
        select: {
          id: true,
          organizationId: true,
          organization: { select: { status: true } },
        },
      },
    },
  });
  if (!app || app.source !== "native" || !app.job) {
    throw new NotFoundError("APPLICATION_NOT_FOUND", "Application not found.");
  }
  const isCandidate = app.candidateId === actor.id;
  if (app.status === "DRAFT") {
    // Drafts are never org-visible and never open messaging (B05/B06).
    throw new NotFoundError("APPLICATION_NOT_FOUND", "Application not found.");
  }
  if (!isCandidate) {
    const ctx = await requireOrgContext(app.job.organizationId, actor.id);
    await requireApplicationAccess(ctx, applicationId, "candidates.review");
    if (ctx.role === "viewer") {
      throw new ForbiddenError(
        "PERMISSION_DENIED",
        "Viewers cannot message candidates.",
      );
    }
  }
  const terminal = (RECRUITMENT_TERMINAL as readonly string[]).includes(app.status);
  const existing = await db.conversation.findFirst({
    where: { type: "RECRUITMENT", applicationId },
    select: { id: true },
  });
  if (!existing && terminal) {
    throw new ConflictError(
      "CONTEXT_CLOSED",
      "This application is closed; a new conversation cannot be opened.",
    );
  }
  let conversationId = existing?.id;
  if (!conversationId) {
    try {
      const conversation = await db.$transaction((tx) =>
        createConversationTx(tx, {
          type: "RECRUITMENT",
          createdById: actor.id,
          applicationId: app.id,
          organizationId: app.job!.organizationId,
          jobId: app.job!.id,
          participants: [
            { userId: app.candidateId },
            ...(isCandidate ? [] : [{ userId: actor.id }]),
          ],
          systemEvent: "context.opened",
        }),
      );
      conversationId = conversation.id;
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      const raced = await db.conversation.findFirstOrThrow({
        where: { type: "RECRUITMENT", applicationId },
        select: { id: true },
      });
      conversationId = raced.id;
    }
  }
  // Join-on-open for scoped org members (revocation: leaving the org or
  // hiring team blocks future sends via sendBlockedReason + join checks;
  // participant row is marked REMOVED by removeParticipant/org flows).
  const participant = await db.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: actor.id },
    },
  });
  if (!participant) {
    await db.$transaction(async (tx) => {
      await tx.conversationParticipant.create({
        data: { conversationId: conversationId!, userId: actor.id },
      });
      await systemMessageTx(tx, conversationId!, "participant.joined", {});
    });
  } else if (participant.status !== "ACTIVE" && !terminal) {
    await db.conversationParticipant.update({
      where: { id: participant.id },
      data: { status: "ACTIVE", leftAt: null },
    });
  }
  return reloadDto(conversationId, actor.id, presence);
}

/**
 * Review conversation: contributor + assigned reviewer only. Informal
 * clarification; chat never accepts a submission, issues evidence or
 * alters the review record (B03 owns those transitions).
 */
export async function openReviewConversation(
  actor: Actor,
  reviewId: string,
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const review = await db.review.findUnique({
    where: { id: reviewId },
    select: {
      id: true,
      reviewerId: true,
      reviewRequest: {
        select: { contributorId: true, status: true },
      },
    },
  });
  if (!review) throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
  const contributorId = review.reviewRequest.contributorId;
  if (actor.id !== contributorId && actor.id !== review.reviewerId) {
    throw new NotFoundError("REVIEW_NOT_FOUND", "Review not found.");
  }
  const closed =
    review.reviewRequest.status === "CANCELLED" ||
    review.reviewRequest.status === "EXPIRED";
  const existing = await db.conversation.findFirst({
    where: { type: "REVIEW", reviewId },
    select: { id: true },
  });
  if (!existing && closed) {
    throw new ConflictError(
      "CONTEXT_CLOSED",
      "This review is closed; a new conversation cannot be opened.",
    );
  }
  let conversationId = existing?.id;
  if (!conversationId) {
    try {
      const conversation = await db.$transaction((tx) =>
        createConversationTx(tx, {
          type: "REVIEW",
          createdById: actor.id,
          reviewId: review.id,
          participants: [{ userId: contributorId }, { userId: review.reviewerId }],
          systemEvent: "context.opened",
        }),
      );
      conversationId = conversation.id;
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      const raced = await db.conversation.findFirstOrThrow({
        where: { type: "REVIEW", reviewId },
        select: { id: true },
      });
      conversationId = raced.id;
    }
  }
  return reloadDto(conversationId, actor.id, presence);
}

/**
 * Project conversation: owner or enrolled learner may open; enrollees
 * are NOT auto-added as a group (B02 has no team model) — membership is
 * explicit via invitations. One conversation per project.
 */
export async function openProjectConversation(
  actor: Actor,
  projectId: string,
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const project = await db.project.findFirst({
    where: { OR: [{ id: projectId }, { slug: projectId }] },
    select: { id: true, title: true, ownerId: true, status: true, visibility: true },
  });
  if (!project) throw new NotFoundError("PROJECT_NOT_FOUND", "Project not found.");
  const isOwner = project.ownerId === actor.id;
  const enrollment = isOwner
    ? null
    : await db.projectEnrollment.findFirst({
        where: { projectId: project.id, userId: actor.id },
        select: { id: true },
      });
  if (!isOwner && !enrollment) {
    throw new ForbiddenError(
      "PROJECT_ACCESS_REQUIRED",
      "Enroll in this project or own it to open its conversation.",
    );
  }
  const existing = await db.conversation.findFirst({
    where: { type: "PROJECT", projectId: project.id },
    select: { id: true },
  });
  let conversationId = existing?.id;
  if (!conversationId) {
    try {
      const conversation = await db.$transaction((tx) =>
        createConversationTx(tx, {
          type: "PROJECT",
          title: project.title,
          createdById: actor.id,
          projectId: project.id,
          participants: [
            {
              userId: actor.id,
              role: isOwner ? "OWNER" : "ADMIN",
            },
            ...(project.ownerId && !isOwner
              ? [{ userId: project.ownerId, role: "OWNER" }]
              : []),
          ],
          systemEvent: "context.opened",
        }),
      );
      conversationId = conversation.id;
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      const raced = await db.conversation.findFirstOrThrow({
        where: { type: "PROJECT", projectId: project.id },
        select: { id: true },
      });
      conversationId = raced.id;
    }
  }
  const participant = await db.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: actor.id } },
  });
  if (!participant) {
    // Existing project conversation: joining needs an invitation (or
    // ownership), enrolment alone does not grant history access.
    if (!isOwner) {
      throw new ForbiddenError(
        "INVITATION_REQUIRED",
        "This project conversation already exists. Ask the owner or an admin to invite you.",
      );
    }
    await db.conversationParticipant.create({
      data: { conversationId, userId: actor.id, role: "OWNER" },
    });
  }
  return reloadDto(conversationId, actor.id, presence);
}

// ---------- Conversation settings / participant preferences ----------

export async function patchConversation(
  actor: Actor,
  conversationId: string,
  input: { title?: string; description?: string },
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type !== "GROUP" && ctx.conversation.type !== "PROJECT") {
    throw new ValidationError(
      "NOT_EDITABLE",
      "Only group and project conversations can be renamed.",
    );
  }
  requireGroupManager(ctx);
  const title =
    input.title !== undefined
      ? cleanText(input.title, LIMITS.titleMaxChars)
      : undefined;
  if (title !== undefined && title.length < 2) {
    throw new ValidationError("TITLE_REQUIRED", "Name must be at least 2 characters.");
  }
  await db.$transaction(async (tx) => {
    await tx.conversation.update({
      where: { id: conversationId },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(input.description !== undefined
          ? {
              description: cleanText(
                input.description,
                LIMITS.descriptionMaxChars,
              ),
            }
          : {}),
        version: { increment: 1 },
      },
    });
    if (title !== undefined && title !== ctx.conversation.title) {
      await systemMessageTx(tx, conversationId, "conversation.renamed", {});
    }
    await auditTx(tx, {
      actorId: actor.id,
      action: "conversation.updated",
      conversationId,
      entityType: "conversation",
      entityId: conversationId,
      metadata: { type: ctx.conversation.type },
    });
  });
  await broadcastConversationUpdated(conversationId, actor.id);
  return reloadDto(conversationId, actor.id, presence);
}

/** Per-participant archive/mute/pin — never affects other participants. */
export async function setParticipantPreferences(
  actor: Actor,
  conversationId: string,
  input: { archived?: boolean; muted?: boolean; pinned?: boolean },
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  const now = new Date();
  await db.conversationParticipant.update({
    where: { id: ctx.me.id },
    data: {
      ...(input.archived !== undefined
        ? { archivedAt: input.archived ? now : null }
        : {}),
      ...(input.muted !== undefined
        ? {
            // Mute is indefinite until unmuted (far-future sentinel is
            // avoided; mutedUntil = max date keeps comparisons simple).
            mutedUntil: input.muted ? new Date("9999-12-31T00:00:00.000Z") : null,
          }
        : {}),
      ...(input.pinned !== undefined
        ? { pinnedAt: input.pinned ? now : null }
        : {}),
    },
  });
  broadcastToUser(actor.id, SERVER_EVENTS.conversationUpdated, {
    conversationId,
  });
  return reloadDto(conversationId, actor.id, presence);
}

export async function leaveConversation(
  actor: Actor,
  conversationId: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type === "DIRECT") {
    throw new ValidationError(
      "CANNOT_LEAVE_DIRECT",
      "Direct conversations cannot be left; archive or block instead.",
    );
  }
  const activeOthers = ctx.conversation.participants.filter(
    (p) => p.status === "ACTIVE" && p.userId !== actor.id,
  );
  if (ctx.me.role === "OWNER" && activeOthers.length > 0) {
    const hasOtherOwner = activeOthers.some((p) => p.role === "OWNER");
    if (!hasOtherOwner) {
      throw new ConflictError(
        "OWNER_TRANSFER_REQUIRED",
        "Transfer ownership to another participant before leaving.",
      );
    }
  }
  await db.$transaction(async (tx) => {
    await tx.conversationParticipant.update({
      where: { id: ctx.me.id },
      data: { status: "LEFT", leftAt: new Date() },
    });
    await systemMessageTx(tx, conversationId, "participant.left", {});
    await auditTx(tx, {
      actorId: actor.id,
      action: "participant.left",
      conversationId,
      entityType: "participant",
      entityId: ctx.me.id,
    });
  });
  evictFromConversation(actor.id, conversationId);
  broadcastToConversation(conversationId, SERVER_EVENTS.conversationUpdated, {
    conversationId,
  });
  await broadcastConversationUpdated(conversationId, actor.id);
  return { ok: true };
}

// ---------- Participants & invitations ----------

export async function inviteParticipant(
  actor: Actor,
  conversationId: string,
  toUserId: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type !== "GROUP" && ctx.conversation.type !== "PROJECT") {
    throw new ValidationError(
      "INVITES_NOT_SUPPORTED",
      "Participants can only be invited to group or project conversations.",
    );
  }
  requireGroupManager(ctx);
  const activeCount = ctx.conversation.participants.filter(
    (p) => p.status === "ACTIVE",
  ).length;
  if (activeCount >= LIMITS.groupMaxParticipants) {
    throw new ConflictError(
      "GROUP_FULL",
      `This conversation already has ${LIMITS.groupMaxParticipants} participants.`,
    );
  }
  const existingParticipant = ctx.conversation.participants.find(
    (p) => p.userId === toUserId,
  );
  if (existingParticipant?.status === "ACTIVE") {
    throw new ConflictError("ALREADY_PARTICIPANT", "That person is already in this conversation.");
  }
  const check = await canInvite(actor, toUserId);
  if (!check.allowed) {
    throw new ForbiddenError(
      check.code ?? "MESSAGING_NOT_ALLOWED",
      check.message ?? "That person cannot be invited.",
    );
  }
  const kind =
    ctx.conversation.type === "PROJECT" ? "PROJECT_INVITE" : "GROUP_INVITE";
  try {
    const invitation = await db.$transaction(async (tx) => {
      const created = await tx.conversationInvitation.create({
        data: {
          conversationId,
          kind,
          fromUserId: actor.id,
          toUserId,
          expiresAt: new Date(Date.now() + LIMITS.invitationTtlMs),
        },
      });
      await notifyInvitationTx(tx, {
        toUserId,
        fromName: actor.name,
        kind,
        invitationId: created.id,
        conversationTitle: ctx.conversation.title,
      });
      await auditTx(tx, {
        actorId: actor.id,
        action: "invitation.created",
        conversationId,
        entityType: "invitation",
        entityId: created.id,
        metadata: { kind },
      });
      return created;
    });
    broadcastToUser(toUserId, SERVER_EVENTS.invitationCreated, {
      invitationId: invitation.id,
      conversationId,
      kind,
    });
    broadcastToUser(toUserId, SERVER_EVENTS.notificationCreated, {});
    return { invitationId: invitation.id, status: "PENDING" };
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError(
        "INVITATION_PENDING",
        "An invitation for that person is already pending.",
      );
    }
    throw err;
  }
}

export async function removeParticipant(
  actor: Actor,
  conversationId: string,
  targetUserId: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type !== "GROUP" && ctx.conversation.type !== "PROJECT") {
    throw new ValidationError(
      "REMOVAL_NOT_SUPPORTED",
      "Participants can only be removed from group or project conversations.",
    );
  }
  requireGroupManager(ctx);
  if (targetUserId === actor.id) {
    throw new ValidationError("USE_LEAVE", "Use leave to exit the conversation yourself.");
  }
  const target = ctx.conversation.participants.find(
    (p) => p.userId === targetUserId && p.status === "ACTIVE",
  );
  if (!target) throw new NotFoundError("PARTICIPANT_NOT_FOUND", "Participant not found.");
  if (target.role === "OWNER") {
    throw new ForbiddenError("OWNER_PROTECTED", "The owner cannot be removed.");
  }
  if (ctx.me.role === "ADMIN" && target.role === "ADMIN") {
    throw new ForbiddenError(
      "ADMIN_PROTECTED",
      "Admins cannot remove other admins; ask the owner.",
    );
  }
  await db.$transaction(async (tx) => {
    await tx.conversationParticipant.update({
      where: { id: target.id },
      data: { status: "REMOVED", leftAt: new Date() },
    });
    // Revoke any pending re-invitation races.
    await tx.conversationInvitation.updateMany({
      where: { conversationId, toUserId: targetUserId, status: "PENDING" },
      data: { status: "REVOKED", respondedAt: new Date() },
    });
    await systemMessageTx(tx, conversationId, "participant.removed", {});
    await auditTx(tx, {
      actorId: actor.id,
      action: "participant.removed",
      conversationId,
      entityType: "participant",
      entityId: target.id,
    });
  });
  evictFromConversation(targetUserId, conversationId);
  broadcastToUser(targetUserId, SERVER_EVENTS.conversationRemoved, {
    conversationId,
  });
  await broadcastConversationUpdated(conversationId, actor.id);
  return { ok: true };
}

export async function setParticipantRole(
  actor: Actor,
  conversationId: string,
  targetUserId: string,
  role: "OWNER" | "ADMIN" | "MEMBER",
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type !== "GROUP" && ctx.conversation.type !== "PROJECT") {
    throw new ValidationError("ROLES_NOT_SUPPORTED", "Roles apply to group/project conversations only.");
  }
  if (ctx.me.role !== "OWNER") {
    throw new ForbiddenError("OWNER_ONLY", "Only the owner can change roles.");
  }
  const target = ctx.conversation.participants.find(
    (p) => p.userId === targetUserId && p.status === "ACTIVE",
  );
  if (!target) throw new NotFoundError("PARTICIPANT_NOT_FOUND", "Participant not found.");
  await db.$transaction(async (tx) => {
    await tx.conversationParticipant.update({
      where: { id: target.id },
      data: { role },
    });
    // Ownership transfer: previous owner steps down to ADMIN so exactly
    // one transfer path exists and the group is never ownerless.
    if (role === "OWNER" && targetUserId !== actor.id) {
      await tx.conversationParticipant.update({
        where: { id: ctx.me.id },
        data: { role: "ADMIN" },
      });
    }
    await systemMessageTx(tx, conversationId, "participant.role_changed", {
      role,
    });
    await auditTx(tx, {
      actorId: actor.id,
      action: "participant.role_changed",
      conversationId,
      entityType: "participant",
      entityId: target.id,
      metadata: { role },
    });
  });
  await broadcastConversationUpdated(conversationId);
  return reloadDto(conversationId, actor.id);
}

export async function listInvitations(actor: Actor) {
  assertRegistered(actor);
  const now = new Date();
  // Lazily expire stale invitations (bounded, idempotent).
  await db.conversationInvitation.updateMany({
    where: { toUserId: actor.id, status: "PENDING", expiresAt: { lt: now } },
    data: { status: "EXPIRED", respondedAt: now },
  });
  const rows = await db.conversationInvitation.findMany({
    where: { toUserId: actor.id, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      conversation: { select: { id: true, title: true, type: true } },
    },
  });
  const summaries = await userSummaries(rows.map((r) => r.fromUserId));
  return {
    items: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      from: summaries.get(r.fromUserId) ?? {
        userId: r.fromUserId,
        name: "Member",
        handle: null,
        headline: "",
        avatarUrl: null,
      },
      conversationId: r.conversationId,
      conversationTitle: r.conversation?.title ?? null,
      conversationType: r.conversation?.type ?? null,
      preview: r.preview,
      createdAt: r.createdAt.toISOString(),
      expiresAt: r.expiresAt.toISOString(),
    })),
  };
}

export async function respondInvitation(
  actor: Actor,
  invitationId: string,
  accept: boolean,
  presence?: Map<string, PresenceView>,
) {
  assertRegistered(actor);
  const invitation = await db.conversationInvitation.findFirst({
    where: { id: invitationId, toUserId: actor.id },
  });
  if (!invitation) {
    throw new NotFoundError("INVITATION_NOT_FOUND", "Invitation not found.");
  }
  if (invitation.status !== "PENDING") {
    throw new ConflictError("INVITATION_CLOSED", "This invitation is no longer pending.");
  }
  if (invitation.expiresAt < new Date()) {
    await db.conversationInvitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED", respondedAt: new Date() },
    });
    throw new ConflictError("INVITATION_EXPIRED", "This invitation has expired.");
  }
  if (!accept) {
    await db.$transaction(async (tx) => {
      await tx.conversationInvitation.update({
        where: { id: invitation.id },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
      await auditTx(tx, {
        actorId: actor.id,
        action: "invitation.declined",
        conversationId: invitation.conversationId,
        entityType: "invitation",
        entityId: invitation.id,
        metadata: { kind: invitation.kind },
      });
    });
    return { outcome: "declined" as const };
  }
  // Re-check blocks at accept time (state may have changed).
  const blocks = await blockState(actor.id, invitation.fromUserId);
  if (blocks.aBlockedB || blocks.bBlockedA) {
    throw new ForbiddenError(
      "MESSAGING_NOT_ALLOWED",
      "This invitation can no longer be accepted.",
    );
  }
  if (invitation.kind === "DIRECT_REQUEST") {
    const key = directKey(actor.id, invitation.fromUserId);
    let conversationId: string;
    const existing = await db.conversation.findUnique({
      where: { directKey: key },
      select: { id: true },
    });
    if (existing) {
      conversationId = existing.id;
      await db.conversationInvitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED", respondedAt: new Date() },
      });
    } else {
      const conversation = await db.$transaction(async (tx) => {
        const created = await createConversationTx(tx, {
          type: "DIRECT",
          createdById: invitation.fromUserId,
          directKey: key,
          participants: [
            { userId: invitation.fromUserId },
            { userId: actor.id },
          ],
        });
        await tx.conversationInvitation.update({
          where: { id: invitation.id },
          data: { status: "ACCEPTED", respondedAt: new Date() },
        });
        return created;
      });
      conversationId = conversation.id;
      // The requester's first message becomes the opening message.
      const sender = await db.user.findUnique({
        where: { id: invitation.fromUserId },
        select: { id: true, name: true },
      });
      if (sender && invitation.preview) {
        await sendMessage(
          { id: sender.id, name: sender.name },
          conversationId,
          {
            clientMessageId: `request-${invitation.id}`,
            type: "TEXT",
            body: invitation.preview,
          },
          { skipConsentCheck: true },
        );
      }
    }
    return {
      outcome: "accepted" as const,
      conversation: await reloadDto(conversationId, actor.id, presence),
    };
  }
  const conversationId = invitation.conversationId!;
  const conversation = await loadConversation(conversationId);
  if (!conversation) {
    throw new NotFoundError("CONVERSATION_NOT_FOUND", "Conversation not found.");
  }
  const activeCount = conversation.participants.filter(
    (p) => p.status === "ACTIVE",
  ).length;
  if (activeCount >= LIMITS.groupMaxParticipants) {
    throw new ConflictError("GROUP_FULL", "This conversation is full.");
  }
  await db.$transaction(async (tx) => {
    await tx.conversationInvitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
    const existingParticipant = conversation.participants.find(
      (p) => p.userId === actor.id,
    );
    if (existingParticipant) {
      await tx.conversationParticipant.update({
        where: { id: existingParticipant.id },
        data: {
          status: "ACTIVE",
          leftAt: null,
          role: "MEMBER",
          // Rejoining sees history from rejoin, not the gap.
          visibleFromSequence: conversation.lastSequence,
          readUpToSequence: conversation.lastSequence,
          deliveredUpToSequence: conversation.lastSequence,
        },
      });
    } else {
      await tx.conversationParticipant.create({
        data: {
          conversationId,
          userId: actor.id,
          role: "MEMBER",
          // Group history policy: new members see from join.
          visibleFromSequence: conversation.lastSequence,
          readUpToSequence: conversation.lastSequence,
          deliveredUpToSequence: conversation.lastSequence,
        },
      });
    }
    await systemMessageTx(tx, conversationId, "participant.joined", {});
    await auditTx(tx, {
      actorId: actor.id,
      action: "invitation.accepted",
      conversationId,
      entityType: "invitation",
      entityId: invitation.id,
      metadata: { kind: invitation.kind },
    });
  });
  await broadcastConversationUpdated(conversationId, actor.id);
  return {
    outcome: "accepted" as const,
    conversation: await reloadDto(conversationId, actor.id, presence),
  };
}

// ---------- Messages: history ----------

async function hydrateMessages(
  conversation: ConversationRow,
  rows: Array<Parameters<typeof messageDto>[0] & { replyToId: string | null }>,
  meId: string,
): Promise<MessageDto[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const replyIds = rows
    .map((r) => r.replyToId)
    .filter((v): v is string => Boolean(v));
  const [attachments, reactions, replies, hidden] = await Promise.all([
    db.messageAttachment.findMany({
      where: { messageId: { in: ids } },
      orderBy: { createdAt: "asc" },
    }),
    db.messageReaction.findMany({ where: { messageId: { in: ids } } }),
    replyIds.length
      ? db.message.findMany({
          where: { id: { in: replyIds }, conversationId: conversation.id },
          select: {
            id: true,
            senderId: true,
            type: true,
            body: true,
            deletedAt: true,
          },
        })
      : Promise.resolve([]),
    db.messageHiddenFor.findMany({
      where: { messageId: { in: ids }, userId: meId },
      select: { messageId: true },
    }),
  ]);
  const hiddenIds = new Set(hidden.map((h) => h.messageId));
  const visible = rows.filter((r) => !hiddenIds.has(r.id));
  const summaries = await userSummaries([
    ...visible.map((r) => r.senderId).filter((v): v is string => Boolean(v)),
    ...replies.map((r) => r.senderId).filter((v): v is string => Boolean(v)),
    ...conversation.participants.map((p) => p.userId),
  ]);
  // Read-receipt privacy per participant (bounded participant set).
  const prefs = await Promise.all(
    conversation.participants.map(async (p) => ({
      userId: p.userId,
      readReceipts: (await getPreferences(p.userId)).readReceipts,
    })),
  );
  const readVisible = new Map(prefs.map((p) => [p.userId, p.readReceipts]));
  const blockedSenders = new Set(
    (
      await db.userBlock.findMany({
        where: { blockerId: meId },
        select: { blockedId: true },
      })
    ).map((b) => b.blockedId),
  );
  const replyById = new Map(replies.map((r) => [r.id, r]));
  return visible.map((row) =>
    messageDto(row, {
      summaries,
      attachments: attachments.filter((a) => a.messageId === row.id),
      reactions: reactions.filter((r) => r.messageId === row.id),
      replyTo: row.replyToId ? (replyById.get(row.replyToId) ?? null) : null,
      meId,
      receipts:
        row.senderId === meId
          ? receiptSummary(conversation, row, readVisible)
          : undefined,
      senderBlockedByMe: row.senderId
        ? blockedSenders.has(row.senderId)
        : false,
    }),
  );
}

export async function listMessages(
  actor: Actor,
  conversationId: string,
  input: { cursor?: string; limit?: number; around?: string; after?: number },
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id);
  const limit = Math.min(
    LIMITS.historyPageMax,
    Math.max(1, input.limit ?? LIMITS.historyPageDefault),
  );
  const floor = Math.max(
    ctx.me.visibleFromSequence,
    ctx.me.hiddenUpToSequence,
  );
  // Departed participants see history only up to departure.
  const ceiling =
    ctx.me.status === "ACTIVE"
      ? ctx.conversation.lastSequence
      : Math.min(
          ctx.conversation.lastSequence,
          ctx.me.deliveredUpToSequence || ctx.conversation.lastSequence,
        );
  let where: Prisma.MessageWhereInput = {
    conversationId,
    sequence: { gt: floor, lte: ceiling },
  };
  let order: Prisma.MessageOrderByWithRelationInput = { sequence: "desc" };
  let take = limit + 1;
  if (input.after !== undefined) {
    // Reconnect sync: everything after a known sequence, ascending.
    where = {
      conversationId,
      sequence: { gt: Math.max(floor, input.after), lte: ceiling },
    };
    order = { sequence: "asc" };
    take = Math.min(500, limit + 1);
  } else if (input.around) {
    const anchor = await db.message.findFirst({
      where: { id: input.around, conversationId },
      select: { sequence: true },
    });
    if (!anchor) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
    where = {
      conversationId,
      sequence: {
        gt: floor,
        lte: ceiling,
        gte: anchor.sequence - Math.floor(limit / 2),
        lt: anchor.sequence + Math.ceil(limit / 2) + 1,
      },
    };
    order = { sequence: "asc" };
    take = limit + 1;
  } else if (input.cursor) {
    const cursor = decodeCursor<{ s: number }>(input.cursor);
    if (!cursor || !Number.isInteger(cursor.s)) {
      throw new ValidationError("INVALID_CURSOR", "Pagination cursor is invalid.");
    }
    where = {
      conversationId,
      sequence: { gt: floor, lte: ceiling, lt: cursor.s },
    };
  }
  const rows = await db.message.findMany({ where, orderBy: order, take });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const ascending = [...page].sort((a, b) => a.sequence - b.sequence);
  const items = await hydrateMessages(ctx.conversation, ascending, actor.id);
  const oldest = ascending[0];
  return {
    items,
    nextCursor:
      hasMore && input.after === undefined && oldest
        ? encodeCursor({ s: oldest.sequence })
        : null,
    hasMoreOlder: input.after === undefined ? hasMore : false,
    hasMoreNewer: input.after !== undefined ? hasMore : false,
    latestSequence: ctx.conversation.lastSequence,
    readUpToSequence: ctx.me.readUpToSequence,
    deliveredUpToSequence: ctx.me.deliveredUpToSequence,
  };
}

export async function getMessage(
  actor: Actor,
  conversationId: string,
  messageId: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id);
  const row = await db.message.findFirst({
    where: {
      id: messageId,
      conversationId,
      sequence: {
        gt: Math.max(ctx.me.visibleFromSequence, ctx.me.hiddenUpToSequence),
      },
    },
  });
  if (!row) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
  const [dto] = await hydrateMessages(ctx.conversation, [row], actor.id);
  if (!dto) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
  return dto;
}

// ---------- Messages: send / edit / delete / react / receipts ----------

export async function sendMessage(
  actor: Actor,
  conversationId: string,
  input: SendInput,
  options: { skipConsentCheck?: boolean } = {},
): Promise<{ message: MessageDto; deduplicated: boolean }> {
  assertRegistered(actor);
  // B10 enforcement propagation (REST + realtime share this service).
  await assertNotRestricted(actor.id, "RESTRICT_MESSAGING", "Messaging is restricted on your account by moderation.");
  if (!input.clientMessageId || input.clientMessageId.length > 128) {
    throw new ValidationError(
      "CLIENT_MESSAGE_ID_REQUIRED",
      "clientMessageId is required for idempotent sending.",
    );
  }
  // Idempotent replay: same sender + clientMessageId returns the
  // original message, even across REST/socket retries and reconnects.
  const existing = await db.message.findUnique({
    where: {
      senderId_clientMessageId: {
        senderId: actor.id,
        clientMessageId: input.clientMessageId,
      },
    },
  });
  if (existing) {
    if (existing.conversationId !== conversationId) {
      throw new ConflictError(
        "CLIENT_MESSAGE_ID_REUSED",
        "clientMessageId was already used in another conversation.",
      );
    }
    const ctx = await requireParticipant(conversationId, actor.id);
    const [dto] = await hydrateMessages(ctx.conversation, [existing], actor.id);
    return { message: dto, deduplicated: true };
  }

  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (!options.skipConsentCheck) await assertCanSend(ctx);

  const body = cleanBody(input.body);
  let linkUrl: string | null = null;
  if (input.type === "LINK") {
    if (!input.linkUrl || !isSafeExternalUrl(input.linkUrl)) {
      // Internal app links (shared records) are allowed as paths.
      if (input.linkUrl && /^\/(projects|reviews|applications|jobs|evidence|library|inbox|p)\//.test(input.linkUrl)) {
        linkUrl = input.linkUrl.slice(0, 2048);
      } else {
        throw new ValidationError(
          "INVALID_LINK",
          "Link must be a public http(s) URL or an Aptiverse record path.",
        );
      }
    } else {
      linkUrl = input.linkUrl;
    }
  }
  const attachmentIds = [...new Set(input.attachmentIds ?? [])];
  if (attachmentIds.length > LIMITS.attachmentsPerMessage) {
    throw new ValidationError(
      "TOO_MANY_ATTACHMENTS",
      `At most ${LIMITS.attachmentsPerMessage} attachments per message.`,
    );
  }
  if ((input.type === "IMAGE" || input.type === "FILE") && !attachmentIds.length) {
    throw new ValidationError(
      "ATTACHMENT_REQUIRED",
      "Upload an attachment before sending this message type.",
    );
  }
  if (!body && !attachmentIds.length && input.type !== "LINK") {
    throw new ValidationError("MESSAGE_EMPTY", "Message cannot be empty.");
  }
  if (input.replyToId) {
    const reply = await db.message.findFirst({
      where: {
        id: input.replyToId,
        conversationId,
        sequence: { gt: ctx.me.visibleFromSequence },
      },
      select: { id: true },
    });
    if (!reply) {
      throw new ValidationError(
        "REPLY_NOT_FOUND",
        "The message you are replying to is not in this conversation.",
      );
    }
  }

  const at = new Date();
  let created;
  try {
    created = await db.$transaction(async (tx) => {
      // Bind draft attachments: own uploads, this conversation, unbound.
      if (attachmentIds.length) {
        const drafts = await tx.messageAttachment.findMany({
          where: {
            id: { in: attachmentIds },
            conversationId,
            uploaderId: actor.id,
            messageId: null,
          },
          select: { id: true, kind: true },
        });
        if (drafts.length !== attachmentIds.length) {
          throw new ValidationError(
            "ATTACHMENT_NOT_FOUND",
            "An attachment is missing, already sent, or not yours.",
          );
        }
        const kindMatches =
          input.type === "IMAGE"
            ? drafts.every((d) => d.kind === "IMAGE")
            : input.type === "FILE"
              ? drafts.every((d) => d.kind === "FILE")
              : true;
        if (!kindMatches) {
          throw new ValidationError(
            "ATTACHMENT_KIND_MISMATCH",
            "Attachment kind does not match the message type.",
          );
        }
      }
      const sequence = await allocateSequence(
        tx,
        conversationId,
        previewText({ type: input.type, body }),
        actor.id,
        at,
      );
      const message = await tx.message.create({
        data: {
          conversationId,
          senderId: actor.id,
          type: input.type,
          body,
          linkUrl,
          clientMessageId: input.clientMessageId,
          sequence,
          replyToId: input.replyToId ?? null,
          createdAt: at,
        },
      });
      if (attachmentIds.length) {
        await tx.messageAttachment.updateMany({
          where: { id: { in: attachmentIds } },
          data: { messageId: message.id },
        });
      }
      // Sender's own cursors advance with their message.
      await tx.conversationParticipant.update({
        where: { id: ctx.me.id },
        data: {
          deliveredUpToSequence: sequence,
          readUpToSequence: sequence,
          lastReadAt: at,
          archivedAt: null,
        },
      });
      const fresh = await loadConversation(conversationId, tx);
      if (fresh) {
        await notifyMessageTx(tx, {
          conversation: fresh,
          senderId: actor.id,
          senderName: actor.name,
          messageId: message.id,
        });
      }
      return message;
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      // Concurrent duplicate send won the race; return the winner.
      const winner = await db.message.findUnique({
        where: {
          senderId_clientMessageId: {
            senderId: actor.id,
            clientMessageId: input.clientMessageId,
          },
        },
      });
      if (winner && winner.conversationId === conversationId) {
        const freshCtx = await requireParticipant(conversationId, actor.id);
        const [dto] = await hydrateMessages(
          freshCtx.conversation,
          [winner],
          actor.id,
        );
        return { message: dto, deduplicated: true };
      }
    }
    throw err;
  }

  const freshCtx = await requireParticipant(conversationId, actor.id);
  const [dto] = await hydrateMessages(freshCtx.conversation, [created], actor.id);
  // Persist-then-broadcast: room members get the message; every
  // participant's user room gets list/unread/notification signals.
  broadcastToConversation(conversationId, SERVER_EVENTS.messageCreated, {
    message: dto,
  });
  for (const p of freshCtx.conversation.participants) {
    if (p.userId === actor.id || p.status !== "ACTIVE") continue;
    broadcastToUser(p.userId, SERVER_EVENTS.conversationUpdated, {
      conversationId,
      lastSequence: created.sequence,
    });
    broadcastToUser(p.userId, SERVER_EVENTS.unreadUpdated, { conversationId });
    broadcastToUser(p.userId, SERVER_EVENTS.notificationCreated, {});
  }
  return { message: dto, deduplicated: false };
}

export async function editMessage(
  actor: Actor,
  conversationId: string,
  messageId: string,
  rawBody: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  const message = await db.message.findFirst({
    where: { id: messageId, conversationId },
  });
  if (!message) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
  if (message.senderId !== actor.id) {
    throw new ForbiddenError("NOT_YOUR_MESSAGE", "Only the sender can edit this message.");
  }
  if (message.deletedAt || message.type === "SYSTEM") {
    throw new ConflictError("MESSAGE_NOT_EDITABLE", "This message cannot be edited.");
  }
  if (Date.now() - message.createdAt.getTime() > LIMITS.editWindowMs) {
    throw new ConflictError(
      "EDIT_WINDOW_CLOSED",
      "Messages can be edited within 24 hours of sending.",
    );
  }
  const body = cleanBody(rawBody);
  if (!body && message.type === "TEXT") {
    throw new ValidationError("MESSAGE_EMPTY", "Message cannot be empty.");
  }
  const updated = await db.$transaction(async (tx) => {
    await tx.messageRevision.create({
      data: {
        messageId: message.id,
        previousBody: message.body,
        editedById: actor.id,
      },
    });
    const row = await tx.message.update({
      where: { id: message.id },
      data: { body, editedAt: new Date(), editCount: { increment: 1 } },
    });
    // Refresh list preview when editing the latest message.
    if (ctx.conversation.lastSequence === message.sequence) {
      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessagePreview: previewText(row) },
      });
    }
    await auditTx(tx, {
      actorId: actor.id,
      action: "message.edited",
      conversationId,
      entityType: "message",
      entityId: message.id,
    });
    return row;
  });
  const [dto] = await hydrateMessages(ctx.conversation, [updated], actor.id);
  broadcastToConversation(conversationId, SERVER_EVENTS.messageUpdated, {
    message: dto,
  });
  return dto;
}

export async function deleteMessage(
  actor: Actor,
  conversationId: string,
  messageId: string,
  scope: "me" | "everyone",
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id);
  const message = await db.message.findFirst({
    where: { id: messageId, conversationId },
  });
  if (!message) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
  if (scope === "me") {
    await db.messageHiddenFor.upsert({
      where: { messageId_userId: { messageId, userId: actor.id } },
      update: {},
      create: { messageId, userId: actor.id },
    });
    return { ok: true, scope };
  }
  const isSender = message.senderId === actor.id;
  const moderator = isModerator(actor);
  if (!isSender && !moderator) {
    throw new ForbiddenError(
      "NOT_YOUR_MESSAGE",
      "Only the sender (or a moderator) can delete this message for everyone.",
    );
  }
  if (message.deletedAt) return { ok: true, scope, alreadyDeleted: true };
  if (
    isSender &&
    !moderator &&
    Date.now() - message.createdAt.getTime() > LIMITS.deleteEveryoneWindowMs
  ) {
    throw new ConflictError(
      "DELETE_WINDOW_CLOSED",
      "Delete-for-everyone is available within 24 hours; delete for yourself anytime.",
    );
  }
  const attachments = await db.messageAttachment.findMany({
    where: { messageId },
    select: { id: true, storageKey: true },
  });
  await db.$transaction(async (tx) => {
    await tx.message.update({
      where: { id: messageId },
      data: {
        body: "",
        linkUrl: null,
        deletedAt: new Date(),
        deletedById: actor.id,
        deletionScope: moderator && !isSender ? "moderator" : "everyone",
      },
    });
    await tx.messageAttachment.deleteMany({ where: { messageId } });
    if (ctx.conversation.lastSequence === message.sequence) {
      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessagePreview: "Message deleted" },
      });
    }
    await auditTx(tx, {
      actorId: actor.id,
      action: moderator && !isSender ? "message.moderator_removed" : "message.deleted",
      conversationId,
      entityType: "message",
      entityId: messageId,
      metadata: { scope: moderator && !isSender ? "moderator" : "everyone" },
    });
  });
  // Attachment bytes are removed after commit; a storage failure leaves
  // an orphan object (documented cleanup), never a dangling DB row.
  for (const attachment of attachments) {
    await localMediaStorage.delete(attachment.storageKey).catch(() => {});
  }
  broadcastToConversation(conversationId, SERVER_EVENTS.messageDeleted, {
    conversationId,
    messageId,
    sequence: message.sequence,
    scope: moderator && !isSender ? "moderator" : "everyone",
  });
  return { ok: true, scope };
}

const EMOJI_PATTERN =
  /^(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*|[\u2764\u2B50\u{1F44D}\u{1F44E}]\uFE0F?)$/u;

export async function toggleReaction(
  actor: Actor,
  conversationId: string,
  messageId: string,
  emoji: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (!EMOJI_PATTERN.test(emoji) || emoji.length > 16) {
    throw new ValidationError("INVALID_EMOJI", "Reaction must be a single emoji.");
  }
  const message = await db.message.findFirst({
    where: {
      id: messageId,
      conversationId,
      sequence: { gt: ctx.me.visibleFromSequence },
    },
    select: { id: true, deletedAt: true, type: true },
  });
  if (!message) throw new NotFoundError("MESSAGE_NOT_FOUND", "Message not found.");
  if (message.deletedAt || message.type === "SYSTEM") {
    throw new ConflictError("MESSAGE_NOT_REACTABLE", "This message cannot receive reactions.");
  }
  const existing = await db.messageReaction.findUnique({
    where: {
      messageId_userId_emoji: { messageId, userId: actor.id, emoji },
    },
  });
  let reacted: boolean;
  if (existing) {
    await db.messageReaction.delete({ where: { id: existing.id } });
    reacted = false;
  } else {
    const count = await db.messageReaction.count({
      where: { messageId, userId: actor.id },
    });
    if (count >= LIMITS.reactionsPerMessagePerUser) {
      throw new ConflictError("REACTION_LIMIT", "Reaction limit reached for this message.");
    }
    try {
      await db.messageReaction.create({
        data: { messageId, userId: actor.id, emoji },
      });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
    }
    reacted = true;
  }
  const reactions = await db.messageReaction.findMany({
    where: { messageId },
    select: { emoji: true, userId: true },
  });
  const groups = new Map<string, string[]>();
  for (const r of reactions) {
    groups.set(r.emoji, [...(groups.get(r.emoji) ?? []), r.userId]);
  }
  const payload = {
    conversationId,
    messageId,
    reactions: [...groups.entries()].map(([e, userIds]) => ({
      emoji: e,
      count: userIds.length,
      userIds: userIds.slice(0, 50),
    })),
  };
  broadcastToConversation(conversationId, SERVER_EVENTS.reactionUpdated, payload);
  return { ...payload, reacted };
}

/** Monotonic receipt cursors; regressions are ignored, never applied. */
export async function markReceipts(
  actor: Actor,
  conversationId: string,
  input: { deliveredUpToSequence?: number; readUpToSequence?: number },
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  const cap = ctx.conversation.lastSequence;
  const delivered = Math.min(
    cap,
    Math.max(ctx.me.deliveredUpToSequence, input.deliveredUpToSequence ?? 0),
  );
  const read = Math.min(
    delivered,
    Math.max(ctx.me.readUpToSequence, input.readUpToSequence ?? 0),
  );
  if (
    delivered === ctx.me.deliveredUpToSequence &&
    read === ctx.me.readUpToSequence
  ) {
    return {
      deliveredUpToSequence: delivered,
      readUpToSequence: read,
      changed: false,
    };
  }
  await db.conversationParticipant.update({
    where: { id: ctx.me.id },
    data: {
      deliveredUpToSequence: delivered,
      readUpToSequence: read,
      ...(read > ctx.me.readUpToSequence ? { lastReadAt: new Date() } : {}),
    },
  });
  const prefs = await getPreferences(actor.id);
  broadcastToConversation(conversationId, SERVER_EVENTS.receiptUpdated, {
    conversationId,
    userId: actor.id,
    deliveredUpToSequence: delivered,
    // Read position is only shared when the reader allows receipts.
    readUpToSequence: prefs.readReceipts ? read : null,
  });
  broadcastToUser(actor.id, SERVER_EVENTS.unreadUpdated, { conversationId });
  return { deliveredUpToSequence: delivered, readUpToSequence: read, changed: true };
}

// ---------- Attachments & avatar ----------

export async function uploadAttachment(
  actor: Actor,
  conversationId: string,
  bytes: Buffer,
  rawFileName: string,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  await assertCanSend(ctx);
  const validated = validateAttachment(bytes);
  const storageKey = newStorageKey(validated.extension);
  await localMediaStorage.put(storageKey, validated.bytes);
  try {
    const attachment = await db.messageAttachment.create({
      data: {
        conversationId,
        uploaderId: actor.id,
        kind: validated.kind,
        mimeType: validated.mimeType,
        fileName: safeFileName(rawFileName, validated.extension),
        sizeBytes: validated.bytes.length,
        width: validated.width,
        height: validated.height,
        storageKey,
        sha256: validated.sha256,
      },
    });
    return {
      id: attachment.id,
      kind: attachment.kind,
      mimeType: attachment.mimeType,
      fileName: attachment.fileName,
      sizeBytes: attachment.sizeBytes,
      width: attachment.width,
      height: attachment.height,
      downloadUrl: `/api/v1/messaging/attachments/${attachment.id}/download`,
    };
  } catch (err) {
    await localMediaStorage.delete(storageKey).catch(() => {});
    throw err;
  }
}

export async function downloadAttachment(actor: Actor, attachmentId: string) {
  assertRegistered(actor);
  const attachment = await db.messageAttachment.findUnique({
    where: { id: attachmentId },
    include: { message: { select: { deletedAt: true, sequence: true } } },
  });
  if (!attachment) {
    throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }
  const ctx = await requireParticipant(attachment.conversationId, actor.id);
  const isUploaderDraft =
    attachment.messageId === null && attachment.uploaderId === actor.id;
  if (!isUploaderDraft) {
    if (!attachment.messageId || attachment.message?.deletedAt) {
      throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
    }
    if (
      attachment.message &&
      attachment.message.sequence <= ctx.me.visibleFromSequence
    ) {
      throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
    }
  }
  const bytes = await localMediaStorage.get(attachment.storageKey);
  if (!bytes) {
    throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }
  return {
    bytes,
    mimeType: attachment.mimeType,
    fileName: attachment.fileName,
    kind: attachment.kind,
  };
}

export async function deleteDraftAttachment(actor: Actor, attachmentId: string) {
  assertRegistered(actor);
  const attachment = await db.messageAttachment.findFirst({
    where: { id: attachmentId, uploaderId: actor.id, messageId: null },
  });
  if (!attachment) {
    throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  }
  await db.messageAttachment.delete({ where: { id: attachment.id } });
  await localMediaStorage.delete(attachment.storageKey).catch(() => {});
  return { ok: true };
}

export async function setConversationAvatar(
  actor: Actor,
  conversationId: string,
  bytes: Buffer,
) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id, {
    activeOnly: true,
  });
  if (ctx.conversation.type !== "GROUP" && ctx.conversation.type !== "PROJECT") {
    throw new ValidationError("AVATAR_NOT_SUPPORTED", "Only group/project conversations have avatars.");
  }
  requireGroupManager(ctx);
  const validated = validateAttachment(bytes);
  if (validated.kind !== "IMAGE") {
    throw new ValidationError("AVATAR_MUST_BE_IMAGE", "Avatar must be an image.");
  }
  const storageKey = newStorageKey(validated.extension);
  await localMediaStorage.put(storageKey, validated.bytes);
  const previousKey = ctx.conversation.avatarStorageKey;
  await db.conversation.update({
    where: { id: conversationId },
    data: {
      avatarStorageKey: storageKey,
      avatarMimeType: validated.mimeType,
      version: { increment: 1 },
    },
  });
  if (previousKey) await localMediaStorage.delete(previousKey).catch(() => {});
  await broadcastConversationUpdated(conversationId, actor.id);
  return reloadDto(conversationId, actor.id);
}

export async function getConversationAvatar(actor: Actor, conversationId: string) {
  assertRegistered(actor);
  const ctx = await requireParticipant(conversationId, actor.id);
  if (!ctx.conversation.avatarStorageKey) {
    throw new NotFoundError("AVATAR_NOT_FOUND", "No avatar set.");
  }
  const bytes = await localMediaStorage.get(ctx.conversation.avatarStorageKey);
  if (!bytes) throw new NotFoundError("AVATAR_NOT_FOUND", "No avatar set.");
  return { bytes, mimeType: ctx.conversation.avatarMimeType ?? "image/png" };
}

// ---------- Private search ----------

/**
 * Participant-scoped search only. Never uses the B01 public index and
 * never returns content from conversations the actor is not in.
 * Deleted/hidden/pre-join messages are excluded.
 */
export async function searchMessages(
  actor: Actor,
  input: {
    q: string;
    conversationId?: string;
    type?: string;
    from?: string;
    to?: string;
    cursor?: string;
    limit?: number;
  },
) {
  assertRegistered(actor);
  const q = input.q.trim().slice(0, 200);
  if (q.length < 2) {
    throw new ValidationError("QUERY_TOO_SHORT", "Search needs at least 2 characters.");
  }
  const limit = Math.min(LIMITS.searchPageMax, Math.max(1, input.limit ?? 30));
  const cursor = decodeCursor<{ t: string; id: string }>(input.cursor);
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await db.$queryRaw<
    Array<{
      id: string;
      conversationId: string;
      conversationTitle: string;
      conversationType: string;
      senderId: string | null;
      type: string;
      body: string;
      sequence: number;
      createdAt: Date;
      fileName: string | null;
    }>
  >`
    SELECT m."id", m."conversationId", c."title" AS "conversationTitle",
           c."type" AS "conversationType", m."senderId", m."type",
           m."body", m."sequence", m."createdAt",
           (SELECT a."fileName" FROM "MessageAttachment" a
             WHERE a."messageId" = m."id" LIMIT 1) AS "fileName"
    FROM "Message" m
    JOIN "Conversation" c ON c."id" = m."conversationId"
    JOIN "ConversationParticipant" p
      ON p."conversationId" = m."conversationId" AND p."userId" = ${actor.id}
    WHERE p."status" = 'ACTIVE'
      AND m."deletedAt" IS NULL
      AND m."sequence" > GREATEST(p."visibleFromSequence", p."hiddenUpToSequence")
      AND NOT EXISTS (
        SELECT 1 FROM "MessageHiddenFor" h
        WHERE h."messageId" = m."id" AND h."userId" = ${actor.id})
      AND (
        m."searchVector" @@ websearch_to_tsquery('english', ${q})
        OR m."body" ILIKE ${like}
        OR c."title" ILIKE ${like}
        OR EXISTS (
          SELECT 1 FROM "MessageAttachment" a
          WHERE a."messageId" = m."id" AND a."fileName" ILIKE ${like})
        OR EXISTS (
          SELECT 1 FROM "ConversationParticipant" cp
          JOIN "User" u ON u."id" = cp."userId"
          WHERE cp."conversationId" = c."id" AND u."name" ILIKE ${like})
      )
      ${input.conversationId ? Prisma.sql`AND m."conversationId" = ${input.conversationId}` : Prisma.empty}
      ${input.type ? Prisma.sql`AND c."type" = ${input.type}` : Prisma.empty}
      ${input.from ? Prisma.sql`AND m."createdAt" >= ${new Date(input.from)}` : Prisma.empty}
      ${input.to ? Prisma.sql`AND m."createdAt" <= ${new Date(input.to)}` : Prisma.empty}
      ${cursor ? Prisma.sql`AND (m."createdAt", m."id") < (${new Date(cursor.t)}, ${cursor.id})` : Prisma.empty}
    ORDER BY m."createdAt" DESC, m."id" DESC
    LIMIT ${limit + 1}`;
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const summaries = await userSummaries(
    page.map((r) => r.senderId).filter((v): v is string => Boolean(v)),
  );
  const items = page.map((row) => {
    const body = row.body.replace(/\s+/g, " ").trim();
    const idx = body.toLowerCase().indexOf(q.toLowerCase());
    const snippet =
      idx >= 0
        ? `${idx > 40 ? "…" : ""}${body.slice(Math.max(0, idx - 40), idx + q.length + 80)}${idx + q.length + 80 < body.length ? "…" : ""}`
        : body.slice(0, 140) || row.fileName || previewText(row);
    return {
      messageId: row.id,
      conversationId: row.conversationId,
      conversationTitle: row.conversationTitle,
      conversationType: row.conversationType,
      sender: row.senderId
        ? (summaries.get(row.senderId) ?? null)
        : null,
      type: row.type,
      snippet,
      fileName: row.fileName,
      sequence: row.sequence,
      createdAt: new Date(row.createdAt).toISOString(),
      href: `/inbox?conversation=${row.conversationId}&message=${row.id}`,
    };
  });
  const last = page[page.length - 1];
  return {
    items,
    nextCursor:
      hasMore && last
        ? encodeCursor({
            t: new Date(last.createdAt).toISOString(),
            id: last.id,
          })
        : null,
  };
}

// ---------- User search (for new message / invites) ----------

/**
 * Find people to message/invite. Only users with a discoverable profile
 * (public/unlisted) or an existing connection are returned; private
 * users are not enumerable, emails are never searched or returned.
 */
export async function searchUsers(actor: Actor, rawQuery: string) {
  assertRegistered(actor);
  const q = rawQuery.trim().slice(0, 80);
  if (q.length < 2) return { items: [] };
  const profiles = await db.userProfile.findMany({
    where: {
      userId: { not: actor.id },
      restricted: false,
      visibility: { in: ["public", "unlisted"] },
      OR: [
        { handle: { contains: q.toLowerCase(), mode: "insensitive" } },
        { displayName: { contains: q, mode: "insensitive" } },
        { headline: { contains: q, mode: "insensitive" } },
      ],
    },
    take: 20,
    select: {
      userId: true,
      handle: true,
      displayName: true,
      headline: true,
      avatarMediaId: true,
      allowContact: true,
    },
  });
  const summaries = await userSummaries(profiles.map((p) => p.userId));
  const items = [];
  for (const profile of profiles) {
    const summary = summaries.get(profile.userId);
    if (!summary) continue;
    const blocks = await blockState(actor.id, profile.userId);
    if (blocks.aBlockedB || blocks.bBlockedA) continue;
    items.push({
      ...summary,
      allowContact: profile.allowContact,
    });
  }
  return { items };
}

// ---------- Blocks, reports, preferences ----------

export async function listBlocks(actor: Actor) {
  assertRegistered(actor);
  const rows = await db.userBlock.findMany({
    where: { blockerId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const summaries = await userSummaries(rows.map((r) => r.blockedId));
  return {
    items: rows.map((r) => ({
      user: summaries.get(r.blockedId) ?? {
        userId: r.blockedId,
        name: "Member",
        handle: null,
        headline: "",
        avatarUrl: null,
      },
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function blockUser(actor: Actor, blockedId: string, reason = "") {
  assertRegistered(actor);
  if (blockedId === actor.id) {
    throw new ValidationError("SELF_BLOCK", "You cannot block yourself.");
  }
  const target = await db.user.findUnique({
    where: { id: blockedId },
    select: { id: true },
  });
  if (!target) throw new NotFoundError("USER_NOT_FOUND", "User not found.");
  await db.$transaction(async (tx) => {
    await tx.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId: actor.id, blockedId } },
      update: {},
      create: {
        blockerId: actor.id,
        blockedId,
        reason: cleanText(reason, 300),
      },
    });
    // Pending invitations between the pair are revoked both ways.
    await tx.conversationInvitation.updateMany({
      where: {
        status: "PENDING",
        OR: [
          { fromUserId: actor.id, toUserId: blockedId },
          { fromUserId: blockedId, toUserId: actor.id },
        ],
      },
      data: { status: "REVOKED", respondedAt: new Date() },
    });
    await auditTx(tx, {
      actorId: actor.id,
      action: "user.blocked",
      entityType: "user",
      entityId: blockedId,
    });
  });
  // Presence/typing from the blocked user stops immediately.
  broadcastToUser(actor.id, SERVER_EVENTS.presenceUpdated, {
    userId: blockedId,
    online: false,
    lastSeenAt: null,
  });
  return { ok: true };
}

export async function unblockUser(actor: Actor, blockedId: string) {
  assertRegistered(actor);
  await db.$transaction(async (tx) => {
    await tx.userBlock.deleteMany({
      where: { blockerId: actor.id, blockedId },
    });
    await auditTx(tx, {
      actorId: actor.id,
      action: "user.unblocked",
      entityType: "user",
      entityId: blockedId,
    });
  });
  return { ok: true };
}

export async function createReport(
  actor: Actor,
  input: {
    reportedUserId: string;
    conversationId?: string;
    messageId?: string;
    category: string;
    details?: string;
  },
) {
  assertRegistered(actor);
  if (input.reportedUserId === actor.id) {
    throw new ValidationError("SELF_REPORT", "You cannot report yourself.");
  }
  let conversationId: string | null = null;
  if (input.conversationId) {
    const ctx = await requireParticipant(input.conversationId, actor.id);
    conversationId = ctx.conversation.id;
    const isParticipant = ctx.conversation.participants.some(
      (p) => p.userId === input.reportedUserId,
    );
    if (!isParticipant) {
      throw new ValidationError(
        "REPORT_TARGET_NOT_PARTICIPANT",
        "The reported user is not in this conversation.",
      );
    }
  }
  if (input.messageId) {
    const message = await db.message.findUnique({
      where: { id: input.messageId },
      select: { id: true, conversationId: true, senderId: true },
    });
    if (!message || message.senderId !== input.reportedUserId) {
      throw new ValidationError(
        "REPORT_MESSAGE_MISMATCH",
        "The reported message does not belong to that user.",
      );
    }
    conversationId = message.conversationId;
    await requireParticipant(conversationId, actor.id);
  }
  // Dedupe: one open report per reporter/target/message/category.
  const existing = await db.messageReport.findFirst({
    where: {
      reporterId: actor.id,
      reportedUserId: input.reportedUserId,
      messageId: input.messageId ?? null,
      category: input.category,
      status: { in: ["open", "reviewing"] },
    },
    select: { id: true, status: true },
  });
  if (existing) return { id: existing.id, status: existing.status, deduplicated: true };
  const report = await db.$transaction(async (tx) => {
    const created = await tx.messageReport.create({
      data: {
        reporterId: actor.id,
        reportedUserId: input.reportedUserId,
        conversationId,
        messageId: input.messageId ?? null,
        category: input.category,
        details: cleanText(input.details ?? "", 2000),
      },
    });
    await auditTx(tx, {
      actorId: actor.id,
      action: "report.created",
      conversationId,
      entityType: "report",
      entityId: created.id,
      metadata: { category: input.category },
    });
    return created;
  });
  return { id: report.id, status: report.status, deduplicated: false };
}

export async function listMyReports(actor: Actor) {
  assertRegistered(actor);
  const rows = await db.messageReport.findMany({
    where: { reporterId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      category: true,
      status: true,
      createdAt: true,
      conversationId: true,
    },
  });
  return {
    items: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/**
 * Moderation queue (admin only; B10 owns the full trust-and-safety
 * workflow). Content access is explicit-purpose: the queue returns
 * metadata + reporter details; the reported message body is included
 * only here, for the moderator, and every view is audited.
 */
export async function listReportsForModeration(
  actor: Actor,
  input: { status?: string },
) {
  assertRegistered(actor);
  if (!isModerator(actor)) {
    throw new ForbiddenError("MODERATOR_ONLY", "Moderator access required.");
  }
  const rows = await db.messageReport.findMany({
    where: input.status ? { status: input.status } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      message: { select: { id: true, body: true, type: true, deletedAt: true } },
    },
  });
  await audit({
    actorId: actor.id,
    action: "report.queue_viewed",
    entityType: "report",
    entityId: "queue",
    metadata: { count: rows.length, status: input.status ?? "all" },
  });
  const summaries = await userSummaries([
    ...rows.map((r) => r.reporterId),
    ...rows.map((r) => r.reportedUserId),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      category: r.category,
      details: r.details,
      status: r.status,
      reporter: summaries.get(r.reporterId) ?? null,
      reportedUser: summaries.get(r.reportedUserId) ?? null,
      conversationId: r.conversationId,
      message: r.message
        ? {
            id: r.message.id,
            body: r.message.deletedAt ? "" : r.message.body,
            type: r.message.type,
            deleted: Boolean(r.message.deletedAt),
          }
        : null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function resolveReport(
  actor: Actor,
  reportId: string,
  input: { status: string; resolutionNote?: string; removeMessage?: boolean },
) {
  assertRegistered(actor);
  if (!isModerator(actor)) {
    throw new ForbiddenError("MODERATOR_ONLY", "Moderator access required.");
  }
  if (!["reviewing", "actioned", "dismissed"].includes(input.status)) {
    throw new ValidationError("INVALID_STATUS", "Unknown report status.");
  }
  const report = await db.messageReport.findUnique({ where: { id: reportId } });
  if (!report) throw new NotFoundError("REPORT_NOT_FOUND", "Report not found.");
  await db.$transaction(async (tx) => {
    await tx.messageReport.update({
      where: { id: reportId },
      data: {
        status: input.status,
        resolvedById: actor.id,
        resolutionNote: cleanText(input.resolutionNote ?? "", 1000),
      },
    });
    await auditTx(tx, {
      actorId: actor.id,
      action: "report.resolved",
      conversationId: report.conversationId,
      entityType: "report",
      entityId: reportId,
      metadata: { status: input.status, category: report.category },
    });
  });
  if (input.removeMessage && report.messageId && report.conversationId) {
    await deleteMessage(actor, report.conversationId, report.messageId, "everyone");
  }
  return { ok: true };
}

export async function getMyPreferences(actor: Actor) {
  assertRegistered(actor);
  return getPreferences(actor.id);
}

export async function patchMyPreferences(
  actor: Actor,
  input: Partial<{
    directMessages: string;
    recruiterMessages: string;
    groupInvitations: string;
    messageRequests: boolean;
    presenceVisibility: string;
    readReceipts: boolean;
    typingIndicators: boolean;
    messageNotifications: boolean;
  }>,
) {
  assertRegistered(actor);
  const row = await db.messagingPreference.upsert({
    where: { userId: actor.id },
    update: input,
    create: { userId: actor.id, ...input },
  });
  await audit({
    actorId: actor.id,
    action: "preferences.updated",
    entityType: "user",
    entityId: actor.id,
  });
  return {
    directMessages: row.directMessages,
    recruiterMessages: row.recruiterMessages,
    groupInvitations: row.groupInvitations,
    messageRequests: row.messageRequests,
    presenceVisibility: row.presenceVisibility,
    readReceipts: row.readReceipts,
    typingIndicators: row.typingIndicators,
    messageNotifications: row.messageNotifications,
  };
}

/**
 * Which of `targetIds` may `actor` see presence for? Own presence,
 * preference (everyone/connections) and blocks decide. Bounded batch.
 */
export async function presenceAuthorizedIds(
  actor: Actor,
  targetIds: string[],
): Promise<Set<string>> {
  const ids = [...new Set(targetIds)].slice(0, LIMITS.presenceBatchMax);
  const allowed = new Set<string>();
  for (const id of ids) {
    if (id === actor.id) {
      allowed.add(id);
      continue;
    }
    const blocks = await blockState(actor.id, id);
    if (blocks.aBlockedB || blocks.bBlockedA) continue;
    const prefs = await getPreferences(id);
    if (prefs.presenceVisibility === "nobody") continue;
    if (prefs.presenceVisibility === "everyone") {
      allowed.add(id);
      continue;
    }
    if (await areConnected(actor.id, id)) allowed.add(id);
  }
  return allowed;
}

export { sendBlockedReason, unreadCount };
export type { ParticipantContext };
