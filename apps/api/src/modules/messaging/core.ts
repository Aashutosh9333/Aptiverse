import { db } from "../../lib/db.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors.js";
import { notifyTx } from "../jobs/core.js";

// B07 messaging core: centralized authorization, consent, DTO allowlists,
// cursors, audit and notification helpers. Every messaging handler (REST
// and Socket.IO) MUST authorize through here; client-supplied sender ids,
// roles, organization ids, room names, timestamps and read positions are
// never trusted. PostgreSQL is authoritative; realtime is transport only.
//
// Privacy invariants:
// - A public profile is NOT unrestricted DM eligibility (B04 allowContact
//   + MessagingPreference + blocks decide; see canInitiateDirect).
// - Non-participants learn nothing: missing and forbidden conversations
//   are both 404 CONVERSATION_NOT_FOUND.
// - Audit/notification text never contains message bodies.
// - No end-to-end encryption is claimed anywhere: transport is TLS in
//   production, storage is access-controlled, the server can read bodies
//   (moderation/reports require it).

export const CONVERSATION_TYPES = [
  "DIRECT",
  "GROUP",
  "PROJECT",
  "REVIEW",
  "RECRUITMENT",
  "SUPPORT",
] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const MESSAGE_TYPES = ["TEXT", "IMAGE", "FILE", "LINK", "SYSTEM"] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const REPORT_CATEGORIES = [
  "spam",
  "harassment",
  "fraud",
  "impersonation",
  "threat",
  "inappropriate",
  "other",
] as const;

export const LIMITS = {
  bodyMaxChars: 4000,
  titleMaxChars: 120,
  descriptionMaxChars: 500,
  groupMaxParticipants: 100,
  groupInviteBatch: 20,
  attachmentsPerMessage: 5,
  attachmentMaxBytes: 10_000_000,
  reactionsPerMessagePerUser: 20,
  editWindowMs: 24 * 60 * 60 * 1000,
  deleteEveryoneWindowMs: 24 * 60 * 60 * 1000,
  invitationTtlMs: 14 * 24 * 60 * 60 * 1000,
  historyPageMax: 100,
  historyPageDefault: 50,
  conversationPageMax: 50,
  searchPageMax: 50,
  presenceBatchMax: 50,
  previewMaxChars: 140,
} as const;

/** Application statuses where recruitment messaging is frozen (B06 contract). */
export const RECRUITMENT_TERMINAL = ["WITHDRAWN", "REJECTED", "HIRED"] as const;

export interface Actor {
  id: string;
  name: string;
  role?: string | null;
  isAnonymous?: boolean | null;
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];
export type DbLike = typeof db | Tx;

/** Messaging requires a registered account; guest/anonymous sessions cannot. */
export function assertRegistered(actor: Actor): void {
  if (actor.isAnonymous) {
    throw new ForbiddenError(
      "ACCOUNT_REQUIRED",
      "Create a free account to use messaging. Guest sessions cannot send or receive messages.",
    );
  }
}

export function isModerator(actor: Actor): boolean {
  return actor.role === "admin";
}

// ---------- Preferences ----------

export interface MessagingPrefs {
  directMessages: string;
  recruiterMessages: string;
  groupInvitations: string;
  messageRequests: boolean;
  presenceVisibility: string;
  readReceipts: boolean;
  typingIndicators: boolean;
  messageNotifications: boolean;
}

export const DEFAULT_PREFS: MessagingPrefs = {
  directMessages: "connections",
  recruiterMessages: "connections",
  groupInvitations: "connections",
  messageRequests: true,
  presenceVisibility: "connections",
  readReceipts: true,
  typingIndicators: true,
  messageNotifications: true,
};

export async function getPreferences(
  userId: string,
  client: DbLike = db,
): Promise<MessagingPrefs> {
  const row = await client.messagingPreference.findUnique({ where: { userId } });
  if (!row) return { ...DEFAULT_PREFS };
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

// ---------- Blocks ----------

export async function blockState(a: string, b: string, client: DbLike = db) {
  const rows = await client.userBlock.findMany({
    where: {
      OR: [
        { blockerId: a, blockedId: b },
        { blockerId: b, blockedId: a },
      ],
    },
    select: { blockerId: true, blockedId: true },
  });
  return {
    aBlockedB: rows.some((r) => r.blockerId === a),
    bBlockedA: rows.some((r) => r.blockerId === b),
  };
}

// ---------- Connections (consent graph) ----------

/**
 * "Connections" for preference checks: an existing shared active
 * conversation, shared organization membership, a review relationship
 * (contributor/reviewer), an application relationship (candidate vs
 * hiring org member), or a project relationship (owner vs enrollee).
 * Bounded existence queries only; never a social graph dump.
 */
export async function areConnected(a: string, b: string): Promise<boolean> {
  if (a === b) return true;
  const sharedConversation = await db.conversationParticipant.findFirst({
    where: {
      userId: a,
      status: "ACTIVE",
      conversation: {
        participants: { some: { userId: b, status: "ACTIVE" } },
      },
    },
    select: { id: true },
  });
  if (sharedConversation) return true;
  const sharedOrg = await db.organizationMember.findFirst({
    where: {
      userId: a,
      status: "active",
      organization: {
        members: { some: { userId: b, status: "active" } },
      },
    },
    select: { id: true },
  });
  if (sharedOrg) return true;
  const reviewRel = await db.review.findFirst({
    where: {
      OR: [
        { reviewerId: a, reviewRequest: { contributorId: b } },
        { reviewerId: b, reviewRequest: { contributorId: a } },
      ],
    },
    select: { id: true },
  });
  if (reviewRel) return true;
  const applicationRel = await db.jobApplication.findFirst({
    where: {
      status: { not: "DRAFT" },
      OR: [
        {
          candidateId: a,
          job: {
            organization: {
              members: { some: { userId: b, status: "active" } },
            },
          },
        },
        {
          candidateId: b,
          job: {
            organization: {
              members: { some: { userId: a, status: "active" } },
            },
          },
        },
      ],
    },
    select: { id: true },
  });
  if (applicationRel) return true;
  const projectRel = await db.project.findFirst({
    where: {
      OR: [
        { ownerId: a, enrollments: { some: { userId: b } } },
        { ownerId: b, enrollments: { some: { userId: a } } },
      ],
    },
    select: { id: true },
  });
  return Boolean(projectRel);
}

function preferenceAllows(
  setting: string,
  connected: boolean,
): boolean {
  if (setting === "everyone") return true;
  if (setting === "nobody") return false;
  return connected; // connections
}

export type DirectDecision =
  | { outcome: "allow"; via: "existing" | "preference" }
  | { outcome: "request" }
  | { outcome: "deny"; code: string; message: string };

/**
 * May `from` start (or continue) a DIRECT conversation with `to`?
 * Order: self → blocked → existing conversation → recipient preference
 * (+ B04 allowContact for strangers) → message request → deny.
 * The denial message never reveals which preference/block caused it.
 */
export async function canInitiateDirect(
  from: Actor,
  toUserId: string,
): Promise<DirectDecision> {
  if (from.id === toUserId) {
    return {
      outcome: "deny",
      code: "SELF_MESSAGE",
      message: "You cannot message yourself.",
    };
  }
  const target = await db.user.findUnique({
    where: { id: toUserId },
    select: {
      id: true, banned: true, isAnonymous: true,
      accountLifecycle: { select: { state: true } },
    },
  });
  if (!target || target.isAnonymous) {
    return {
      outcome: "deny",
      code: "USER_NOT_FOUND",
      message: "That user cannot be messaged.",
    };
  }
  if (target.accountLifecycle && target.accountLifecycle.state !== "active") {
    return {
      outcome: "deny",
      code: "USER_UNAVAILABLE",
      message: "That user cannot be messaged.",
    };
  }
  if (target.banned) {
    return {
      outcome: "deny",
      code: "USER_UNAVAILABLE",
      message: "That user cannot be messaged.",
    };
  }
  const blocks = await blockState(from.id, toUserId);
  if (blocks.aBlockedB) {
    return {
      outcome: "deny",
      code: "BLOCKED_BY_YOU",
      message: "You blocked this person. Unblock them to message again.",
    };
  }
  if (blocks.bBlockedA) {
    // Indistinguishable from a closed preference: blocking is private.
    return {
      outcome: "deny",
      code: "MESSAGING_NOT_ALLOWED",
      message: "This person is not accepting direct messages from you.",
    };
  }
  const existing = await db.conversation.findUnique({
    where: { directKey: directKey(from.id, toUserId) },
    select: { id: true },
  });
  if (existing) return { outcome: "allow", via: "existing" };

  const [prefs, profile, connected] = await Promise.all([
    getPreferences(toUserId),
    db.userProfile.findUnique({
      where: { userId: toUserId },
      select: { allowContact: true, visibility: true, restricted: true },
    }),
    areConnected(from.id, toUserId),
  ]);
  if (profile?.restricted) {
    return {
      outcome: "deny",
      code: "MESSAGING_NOT_ALLOWED",
      message: "This person is not accepting direct messages from you.",
    };
  }
  const allowedByPreference = preferenceAllows(prefs.directMessages, connected);
  // B04 consent: a stranger (not connected) additionally needs the
  // profile's allowContact opt-in. A public profile alone is not consent.
  const allowedByProfile = connected || Boolean(profile?.allowContact);
  if (allowedByPreference && allowedByProfile) {
    return { outcome: "allow", via: "preference" };
  }
  if (prefs.messageRequests && prefs.directMessages !== "nobody") {
    return { outcome: "request" };
  }
  return {
    outcome: "deny",
    code: "MESSAGING_NOT_ALLOWED",
    message: "This person is not accepting direct messages from you.",
  };
}

/** May `from` invite `to` into a group/project conversation? */
export async function canInvite(
  from: Actor,
  toUserId: string,
): Promise<{ allowed: boolean; code?: string; message?: string }> {
  if (from.id === toUserId) {
    return { allowed: false, code: "SELF_INVITE", message: "You are already in this conversation." };
  }
  const target = await db.user.findUnique({
    where: { id: toUserId },
    select: {
      id: true, banned: true, isAnonymous: true,
      accountLifecycle: { select: { state: true } },
    },
  });
  if (!target || target.isAnonymous || target.banned) {
    return { allowed: false, code: "USER_NOT_FOUND", message: "That user cannot be invited." };
  }
  const blocks = await blockState(from.id, toUserId);
  if (blocks.aBlockedB || blocks.bBlockedA) {
    return {
      allowed: false,
      code: "MESSAGING_NOT_ALLOWED",
      message: "This person cannot be invited by you.",
    };
  }
  const [prefs, connected] = await Promise.all([
    getPreferences(toUserId),
    areConnected(from.id, toUserId),
  ]);
  if (!preferenceAllows(prefs.groupInvitations, connected)) {
    return {
      allowed: false,
      code: "MESSAGING_NOT_ALLOWED",
      message: "This person is not accepting group invitations from you.",
    };
  }
  return { allowed: true };
}

// ---------- Conversation access ----------

export const conversationInclude = {
  participants: {
    orderBy: { joinedAt: "asc" as const },
  },
} as const;

export type ConversationRow = NonNullable<
  Awaited<ReturnType<typeof loadConversation>>
>;
export type ParticipantRow = ConversationRow["participants"][number];

export async function loadConversation(conversationId: string, client: DbLike = db) {
  return client.conversation.findUnique({
    where: { id: conversationId },
    include: conversationInclude,
  });
}

export interface ParticipantContext {
  conversation: ConversationRow;
  me: ParticipantRow;
}

/**
 * Central participant authorization. Non-participants and missing
 * conversations are indistinguishable (404). LEFT/REMOVED participants
 * keep read access to history up to their departure sequence unless
 * `activeOnly` is set (sending, inviting, preference changes).
 */
export async function requireParticipant(
  conversationId: string,
  userId: string,
  options: { activeOnly?: boolean } = {},
): Promise<ParticipantContext> {
  const conversation = await loadConversation(conversationId);
  const me = conversation?.participants.find((p) => p.userId === userId);
  if (!conversation || !me) {
    throw new NotFoundError("CONVERSATION_NOT_FOUND", "Conversation not found.");
  }
  if (options.activeOnly && me.status !== "ACTIVE") {
    throw new ForbiddenError(
      "NOT_A_PARTICIPANT",
      "You are no longer a participant in this conversation.",
    );
  }
  return { conversation, me };
}

export function requireGroupManager(ctx: ParticipantContext): void {
  if (ctx.me.role !== "OWNER" && ctx.me.role !== "ADMIN") {
    throw new ForbiddenError(
      "GROUP_MANAGER_ONLY",
      "Only the group owner or an admin can do that.",
    );
  }
}

/**
 * Why sending is currently blocked, or null when allowed. Context state
 * is re-derived from the authoritative domain rows on every send:
 * recruitment terminal states freeze, cancelled/expired reviews freeze,
 * suspended organizations freeze recruitment chat, blocks freeze DIRECT.
 * Formal records (application stage, review decision, evidence) are
 * never changed by chat.
 */
export async function sendBlockedReason(
  ctx: ParticipantContext,
): Promise<{ code: string; message: string } | null> {
  const { conversation, me } = ctx;
  if (me.status !== "ACTIVE") {
    return {
      code: "NOT_A_PARTICIPANT",
      message: "You are no longer a participant in this conversation.",
    };
  }
  if (conversation.type === "DIRECT") {
    const other = conversation.participants.find((p) => p.userId !== me.userId);
    if (other) {
      const blocks = await blockState(me.userId, other.userId);
      if (blocks.aBlockedB) {
        return {
          code: "BLOCKED_BY_YOU",
          message: "You blocked this person. Unblock them to message again.",
        };
      }
      if (blocks.bBlockedA) {
        return {
          code: "MESSAGING_NOT_ALLOWED",
          message: "You can no longer message this person.",
        };
      }
    }
  }
  if (conversation.type === "RECRUITMENT" && conversation.applicationId) {
    const app = await db.jobApplication.findUnique({
      where: { id: conversation.applicationId },
      select: {
        status: true,
        job: { select: { organization: { select: { status: true } } } },
      },
    });
    if (!app || app.status === "DRAFT") {
      return { code: "CONTEXT_CLOSED", message: "This conversation is closed." };
    }
    if ((RECRUITMENT_TERMINAL as readonly string[]).includes(app.status)) {
      return {
        code: "CONTEXT_CLOSED",
        message:
          "This application is closed, so messaging is read-only. History stays available.",
      };
    }
    if (app.job?.organization.status === "suspended") {
      return {
        code: "ORGANIZATION_SUSPENDED",
        message: "This organization is suspended; messaging is read-only.",
      };
    }
  }
  if (conversation.type === "REVIEW" && conversation.reviewId) {
    const review = await db.review.findUnique({
      where: { id: conversation.reviewId },
      select: {
        assignment: { select: { status: true } },
        reviewRequest: { select: { status: true } },
      },
    });
    if (
      !review ||
      review.reviewRequest.status === "CANCELLED" ||
      review.reviewRequest.status === "EXPIRED"
    ) {
      return {
        code: "CONTEXT_CLOSED",
        message: "This review is closed, so messaging is read-only.",
      };
    }
  }
  return null;
}

export async function assertCanSend(ctx: ParticipantContext): Promise<void> {
  const blocked = await sendBlockedReason(ctx);
  if (blocked) throw new ForbiddenError(blocked.code, blocked.message);
}

// ---------- Keys, cursors, previews ----------

export function directKey(a: string, b: string): string {
  return [a, b].sort().join(":");
}

export function encodeCursor(value: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

export function decodeCursor<T extends Record<string, unknown>>(
  raw: string | undefined,
): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as T;
    if (!parsed || typeof parsed !== "object") throw new Error("bad cursor");
    return parsed;
  } catch {
    throw new ValidationError("INVALID_CURSOR", "Pagination cursor is invalid.");
  }
}

export function previewText(input: {
  type: string;
  body: string;
  deletedAt?: Date | null;
  systemEvent?: string | null;
}): string {
  if (input.deletedAt) return "Message deleted";
  if (input.type === "SYSTEM") return systemEventText(input.systemEvent ?? "");
  const body = input.body.replace(/\s+/g, " ").trim();
  if (body) return body.slice(0, LIMITS.previewMaxChars);
  if (input.type === "IMAGE") return "Photo";
  if (input.type === "FILE") return "Attachment";
  if (input.type === "LINK") return "Link";
  return "";
}

export function systemEventText(event: string): string {
  const map: Record<string, string> = {
    "conversation.created": "Conversation created",
    "participant.joined": "joined the conversation",
    "participant.left": "left the conversation",
    "participant.removed": "was removed from the conversation",
    "participant.role_changed": "role changed",
    "conversation.renamed": "Conversation renamed",
    "context.opened": "Conversation opened",
  };
  return map[event] ?? "Conversation updated";
}

// ---------- Sequence allocation + system messages ----------

/**
 * Allocate the next per-conversation sequence inside the caller's
 * transaction. The UPDATE takes the conversation row lock, so concurrent
 * sends serialize and history order is total. Also refreshes the list
 * preview/lastMessageAt atomically with the message insert.
 */
export async function allocateSequence(
  tx: Tx,
  conversationId: string,
  preview: string,
  senderId: string | null,
  at: Date,
): Promise<number> {
  const updated = await tx.conversation.update({
    where: { id: conversationId },
    data: {
      lastSequence: { increment: 1 },
      lastMessageAt: at,
      lastMessagePreview: preview.slice(0, LIMITS.previewMaxChars),
      lastMessageSenderId: senderId,
    },
    select: { lastSequence: true },
  });
  return updated.lastSequence;
}

export async function systemMessageTx(
  tx: Tx,
  conversationId: string,
  event: string,
  meta: Record<string, unknown> = {},
) {
  const at = new Date();
  const sequence = await allocateSequence(
    tx,
    conversationId,
    systemEventText(event),
    null,
    at,
  );
  return tx.message.create({
    data: {
      conversationId,
      senderId: null,
      type: "SYSTEM",
      body: "",
      sequence,
      systemEvent: event,
      systemMeta: meta as never,
      createdAt: at,
    },
  });
}

// ---------- Audit (metadata only, append-only table) ----------

const AUDIT_META_KEYS = new Set([
  "type",
  "category",
  "scope",
  "role",
  "status",
  "count",
  "kind",
  "context",
  "reasonCode",
]);

export function sanitizeAuditMeta(
  meta: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (!AUDIT_META_KEYS.has(key)) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      out[key] = typeof value === "string" ? value.slice(0, 80) : value;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

export async function auditTx(
  tx: Tx,
  input: {
    actorId: string | null;
    action: string;
    conversationId?: string | null;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
) {
  await tx.messagingAuditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      conversationId: input.conversationId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: sanitizeAuditMeta(input.metadata) as never,
    },
  });
}

export async function audit(input: Parameters<typeof auditTx>[1]) {
  await db.$transaction((tx) => auditTx(tx, input));
}

// ---------- Notifications (content-free, deduped, mute-aware) ----------

/**
 * Notify active participants about a new message. Text is content-free
 * (no body preview) with a deep link; dedupeKey makes retries safe;
 * muted/archived participants and users who disabled message
 * notifications are skipped. Grouping: one notification per
 * conversation per unread burst (key includes the read cursor epoch),
 * so a busy group cannot flood the notification list.
 */
export async function notifyMessageTx(
  tx: Tx,
  input: {
    conversation: ConversationRow;
    senderId: string;
    senderName: string;
    messageId: string;
  },
) {
  const { conversation } = input;
  const now = new Date();
  for (const participant of conversation.participants) {
    if (participant.userId === input.senderId) continue;
    if (participant.status !== "ACTIVE") continue;
    if (participant.mutedUntil && participant.mutedUntil > now) continue;
    const prefs = await getPreferences(participant.userId, tx);
    if (!prefs.messageNotifications) continue;
    const label =
      conversation.type === "DIRECT"
        ? input.senderName
        : conversation.title || "a conversation";
    await notifyTx(tx, {
      userId: participant.userId,
      type: "message",
      text: `New message from ${label}`,
      href: `/inbox?conversation=${conversation.id}`,
      dedupeKey: `msg:${conversation.id}:${participant.userId}:${participant.readUpToSequence}`,
    });
  }
}

export async function notifyInvitationTx(
  tx: Tx,
  input: {
    toUserId: string;
    fromName: string;
    kind: string;
    invitationId: string;
    conversationTitle?: string;
  },
) {
  const prefs = await getPreferences(input.toUserId, tx);
  if (!prefs.messageNotifications) return;
  const text =
    input.kind === "DIRECT_REQUEST"
      ? `${input.fromName} wants to message you`
      : `${input.fromName} invited you to ${input.conversationTitle || "a conversation"}`;
  await notifyTx(tx, {
    userId: input.toUserId,
    type: "message_invitation",
    text,
    href: "/inbox?filter=requests",
    dedupeKey: `msg-invite:${input.invitationId}`,
  });
}

// ---------- User summaries + DTOs ----------

export interface UserSummary {
  userId: string;
  name: string;
  handle: string | null;
  headline: string;
  avatarUrl: string | null;
}

export async function userSummaries(
  userIds: string[],
  client: DbLike = db,
): Promise<Map<string, UserSummary>> {
  const ids = [...new Set(userIds)];
  if (!ids.length) return new Map();
  const [users, profiles] = await Promise.all([
    client.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, image: true },
    }),
    client.userProfile.findMany({
      where: { userId: { in: ids } },
      select: {
        userId: true,
        handle: true,
        headline: true,
        displayName: true,
        avatarMediaId: true,
        visibility: true,
      },
    }),
  ]);
  const profileById = new Map(profiles.map((p) => [p.userId, p]));
  const out = new Map<string, UserSummary>();
  for (const user of users) {
    const profile = profileById.get(user.id);
    out.set(user.id, {
      userId: user.id,
      name: profile?.displayName || user.name,
      handle: profile?.handle ?? null,
      headline: profile?.headline ?? "",
      // Media route only serves public/unlisted avatars to others;
      // private-profile avatars stay initials in the UI (no broken img).
      avatarUrl:
        profile?.avatarMediaId && profile.visibility !== "private"
          ? `/api/v1/media/${profile.avatarMediaId}`
          : user.image,
    });
  }
  return out;
}

export interface PresenceView {
  online: boolean;
  lastSeenAt: string | null;
}

export interface ContextDto {
  kind: string;
  title: string;
  subtitle: string;
  href: string | null;
  referenceId: string | null;
  status: string | null;
}

/** Live context summary; titles/status re-derived, never stored copies. */
export async function contextDto(
  conversation: ConversationRow,
): Promise<ContextDto | null> {
  switch (conversation.type) {
    case "PROJECT": {
      if (!conversation.projectId) return null;
      const project = await db.project.findUnique({
        where: { id: conversation.projectId },
        select: { id: true, slug: true, title: true, status: true },
      });
      if (!project) return null;
      return {
        kind: "project",
        title: project.title,
        subtitle: "Project conversation",
        href: `/projects/${project.slug}`,
        referenceId: project.id,
        status: project.status,
      };
    }
    case "REVIEW": {
      if (!conversation.reviewId) return null;
      const review = await db.review.findUnique({
        where: { id: conversation.reviewId },
        select: {
          id: true,
          status: true,
          outcome: true,
          reviewRequest: {
            select: {
              status: true,
              submission: { select: { id: true } },
            },
          },
        },
      });
      if (!review) return null;
      return {
        kind: "review",
        title: "Engineering review",
        subtitle:
          "Informal clarification only — decisions and evidence stay in the review record.",
        href: `/reviews/${review.reviewRequest.submission.id}`,
        referenceId: review.id,
        status: review.reviewRequest.status,
      };
    }
    case "RECRUITMENT": {
      if (!conversation.applicationId) return null;
      const app = await db.jobApplication.findUnique({
        where: { id: conversation.applicationId },
        select: {
          id: true,
          status: true,
          job: {
            select: {
              id: true,
              title: true,
              organization: { select: { id: true, name: true } },
            },
          },
        },
      });
      if (!app) return null;
      return {
        kind: "application",
        title: app.job?.title ?? "Application",
        subtitle: app.job?.organization.name ?? "",
        href: "/applications",
        referenceId: app.id,
        status: app.status,
      };
    }
    default:
      return null;
  }
}

export function unreadFloor(me: ParticipantRow): number {
  return Math.max(me.readUpToSequence, me.visibleFromSequence, me.hiddenUpToSequence);
}

export async function unreadCount(
  conversation: ConversationRow,
  me: ParticipantRow,
): Promise<number> {
  return db.message.count({
    where: {
      conversationId: conversation.id,
      sequence: { gt: unreadFloor(me) },
      senderId: { not: me.userId },
      deletedAt: null,
      type: { not: "SYSTEM" },
    },
  });
}

export async function conversationDto(
  conversation: ConversationRow,
  me: ParticipantRow,
  options: {
    summaries?: Map<string, UserSummary>;
    presence?: Map<string, PresenceView>;
    unread?: number;
    blockedByMe?: boolean;
    canSend?: { code: string; message: string } | null;
    withContext?: boolean;
  } = {},
) {
  const summaries =
    options.summaries ??
    (await userSummaries(conversation.participants.map((p) => p.userId)));
  const active = conversation.participants.filter((p) => p.status === "ACTIVE");
  const others = active.filter((p) => p.userId !== me.userId);
  const otherSummary =
    conversation.type === "DIRECT" && others[0]
      ? summaries.get(others[0].userId)
      : undefined;
  const title =
    conversation.type === "DIRECT"
      ? (otherSummary?.name ?? "Conversation")
      : conversation.title || "Conversation";
  const subtitle =
    conversation.type === "DIRECT"
      ? (otherSummary?.headline ?? "")
      : `${active.length} participants`;
  const unread = options.unread ?? (await unreadCount(conversation, me));
  const blocked =
    options.canSend !== undefined
      ? options.canSend
      : await sendBlockedReason({ conversation, me });
  return {
    id: conversation.id,
    type: conversation.type,
    title,
    subtitle,
    description: conversation.description,
    avatarUrl: conversation.avatarStorageKey
      ? `/api/v1/messaging/conversations/${conversation.id}/avatar`
      : (otherSummary?.avatarUrl ?? null),
    isDemo: conversation.isDemo,
    demoLabel: conversation.isDemo ? "Demo conversation (fictional)" : null,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lastMessageAt: conversation.lastMessageAt?.toISOString() ?? null,
    preview: conversation.lastMessagePreview,
    lastMessageSenderId: conversation.lastMessageSenderId,
    lastSequence: conversation.lastSequence,
    unreadCount: unread,
    participantCount: active.length,
    participants: conversation.participants.map((p) => {
      const summary = summaries.get(p.userId);
      return {
        userId: p.userId,
        name: summary?.name ?? "Member",
        handle: summary?.handle ?? null,
        headline: summary?.headline ?? "",
        avatarUrl: summary?.avatarUrl ?? null,
        role: p.role,
        status: p.status,
        joinedAt: p.joinedAt.toISOString(),
        presence: options.presence?.get(p.userId) ?? null,
        readUpToSequence: p.readUpToSequence,
        deliveredUpToSequence: p.deliveredUpToSequence,
      };
    }),
    me: {
      role: me.role,
      status: me.status,
      archived: Boolean(me.archivedAt),
      muted: Boolean(me.mutedUntil && me.mutedUntil > new Date()),
      mutedUntil: me.mutedUntil?.toISOString() ?? null,
      pinned: Boolean(me.pinnedAt),
      readUpToSequence: me.readUpToSequence,
      deliveredUpToSequence: me.deliveredUpToSequence,
      visibleFromSequence: me.visibleFromSequence,
    },
    context: options.withContext ? await contextDto(conversation) : undefined,
    canSend: !blocked,
    sendBlockedReason: blocked,
    blockedByMe: options.blockedByMe ?? false,
    version: conversation.version,
  };
}

export type ConversationDto = Awaited<ReturnType<typeof conversationDto>>;

// ---------- Message DTO ----------

export interface MessageRowLike {
  id: string;
  conversationId: string;
  senderId: string | null;
  type: string;
  body: string;
  linkUrl: string | null;
  clientMessageId: string | null;
  sequence: number;
  replyToId: string | null;
  systemEvent: string | null;
  systemMeta: unknown;
  editedAt: Date | null;
  editCount: number;
  deletedAt: Date | null;
  deletionScope: string | null;
  createdAt: Date;
}

export function messageDto(
  message: MessageRowLike,
  input: {
    summaries: Map<string, UserSummary>;
    attachments?: Array<{
      id: string;
      kind: string;
      mimeType: string;
      fileName: string;
      sizeBytes: number;
      width: number | null;
      height: number | null;
    }>;
    reactions?: Array<{ emoji: string; userId: string }>;
    replyTo?: {
      id: string;
      senderId: string | null;
      type: string;
      body: string;
      deletedAt: Date | null;
    } | null;
    meId: string;
    /** Receipt summary for own messages (bounded counts, group-safe). */
    receipts?: { deliveredCount: number; readCount: number; othersCount: number };
    senderBlockedByMe?: boolean;
  },
) {
  const deleted = Boolean(message.deletedAt);
  const sender = message.senderId
    ? (input.summaries.get(message.senderId) ?? null)
    : null;
  const reactionGroups = new Map<string, string[]>();
  for (const reaction of input.reactions ?? []) {
    const list = reactionGroups.get(reaction.emoji) ?? [];
    list.push(reaction.userId);
    reactionGroups.set(reaction.emoji, list);
  }
  return {
    id: message.id,
    conversationId: message.conversationId,
    sequence: message.sequence,
    clientMessageId: message.clientMessageId,
    sender: sender
      ? {
          userId: sender.userId,
          name: sender.name,
          handle: sender.handle,
          avatarUrl: sender.avatarUrl,
        }
      : null,
    senderId: message.senderId,
    type: message.type,
    body: deleted ? "" : message.body,
    linkUrl: deleted ? null : message.linkUrl,
    replyTo: input.replyTo
      ? {
          id: input.replyTo.id,
          senderId: input.replyTo.senderId,
          senderName: input.replyTo.senderId
            ? (input.summaries.get(input.replyTo.senderId)?.name ?? "Member")
            : "System",
          preview: previewText(input.replyTo),
          deleted: Boolean(input.replyTo.deletedAt),
        }
      : null,
    attachments: deleted
      ? []
      : (input.attachments ?? []).map((a) => ({
          id: a.id,
          kind: a.kind,
          mimeType: a.mimeType,
          fileName: a.fileName,
          sizeBytes: a.sizeBytes,
          width: a.width,
          height: a.height,
          downloadUrl: `/api/v1/messaging/attachments/${a.id}/download`,
        })),
    reactions: [...reactionGroups.entries()].map(([emoji, userIds]) => ({
      emoji,
      count: userIds.length,
      byMe: userIds.includes(input.meId),
      userIds: userIds.slice(0, 50),
    })),
    editedAt: message.editedAt?.toISOString() ?? null,
    editCount: message.editCount,
    deleted,
    deletionScope: message.deletionScope,
    systemEvent: message.systemEvent,
    systemMeta: message.systemMeta ?? null,
    systemText:
      message.type === "SYSTEM"
        ? systemEventText(message.systemEvent ?? "")
        : null,
    senderBlockedByMe: input.senderBlockedByMe ?? false,
    receipts: input.receipts ?? null,
    createdAt: message.createdAt.toISOString(),
  };
}

export type MessageDto = ReturnType<typeof messageDto>;

/** Receipt counts for a message from participant cursors (privacy-aware). */
export function receiptSummary(
  conversation: ConversationRow,
  message: { senderId: string | null; sequence: number },
  readReceiptsVisible: Map<string, boolean>,
) {
  const others = conversation.participants.filter(
    (p) => p.userId !== message.senderId && p.status === "ACTIVE",
  );
  let delivered = 0;
  let read = 0;
  for (const p of others) {
    if (p.deliveredUpToSequence >= message.sequence) delivered += 1;
    // A participant who disabled read receipts never contributes a read
    // signal; delivered still reflects transport receipt.
    if (
      p.readUpToSequence >= message.sequence &&
      readReceiptsVisible.get(p.userId) !== false
    ) {
      read += 1;
    }
  }
  return { deliveredCount: delivered, readCount: read, othersCount: others.length };
}

export { ConflictError, ForbiddenError, NotFoundError, ValidationError };
