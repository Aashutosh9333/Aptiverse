// B11 Support tickets: private conversations between a requester (signed
// in or guest-with-recovery-token) and scoped agents. Internal notes are
// never serialized to requesters. Moderator access is Limited (assigned
// tickets only, scoped queries); Support assignment is Limited (claim /
// release own, never assign others); assign-to-others needs
// admin.support.assign. Every agent action is evented + audited.
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import express, { Router, type Request } from "express";
import { z } from "zod";
import { sendTransactionalEmail } from "../../lib/auth.js";
import { db } from "../../lib/db.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { createRateLimiter, sensitiveRateLimit } from "../../middleware/rate-limit.js";
import {
  ConflictError, ForbiddenError, NotFoundError, ValidationError, isUniqueViolation,
} from "../../shared/errors.js";
import { parse, publicId } from "../admin/shared.js";
import { audit } from "../audit/core.js";
import {
  actorOf, hasPermission, loadAdminActor, requirePermission, withAdminActor,
  type AdminActor, type Permission,
} from "../authorization/core.js";
import {
  ACTIVE_TICKET_STATUSES, ESCALATION_TEAMS, GUEST_TOKEN_TTL_MS, NOTE_KINDS,
  TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES, canTransitionTicket,
  guestTokenMatches, iso, newGuestToken, pageMeta, pageParams, safeText,
  validateAttachment,
} from "../help/core.js";
import { notifyTx } from "../jobs/core.js";
import { localMediaStorage, newStorageKey } from "../portfolio/media.js";

export const router = Router();
const A = "/api/v1/admin";
const guard = (...perms: Permission[]) => [requireAuth, withAdminActor, requirePermission(...perms)];
const ticketCreateLimit = createRateLimiter({ name: "support-create", windowMs: 15 * 60_000, max: 20 });
const guestLimit = createRateLimiter({ name: "support-guest", windowMs: 15 * 60_000, max: 60 });
const rawUpload = express.raw({ type: () => true, limit: "6mb" });

type Ticket = Awaited<ReturnType<typeof db.supportTicket.findFirstOrThrow>>;

function requesterDto(t: Ticket, extra: Record<string, unknown> = {}) {
  return {
    id: t.id, publicId: t.publicId, subject: t.subject, category: t.category,
    priority: t.priority, status: t.status,
    pageUrl: t.pageUrl, browser: t.browser, os: t.os,
    expectedBehavior: t.expectedBehavior, actualBehavior: t.actualBehavior,
    stepsToReproduce: t.stepsToReproduce,
    resolutionSummary: t.resolutionSummary,
    resolvedAt: iso(t.resolvedAt), closedAt: iso(t.closedAt),
    reopenedCount: t.reopenedCount,
    createdAt: iso(t.createdAt), updatedAt: iso(t.updatedAt),
    unread: Boolean(t.lastAgentMessageAt && (!t.requesterLastReadAt || t.lastAgentMessageAt > t.requesterLastReadAt)),
    ...extra,
  };
}
function agentDto(t: Ticket & { requester?: { name: string; email: string } | null; assignee?: { name: string } | null }) {
  return {
    ...requesterDto(t),
    requester: t.requester ? { name: t.requester.name, email: t.requester.email } : null,
    guestEmail: t.guestEmail, guestName: t.guestName,
    assigneeId: t.assigneeId, assignee: t.assignee?.name ?? null,
    escalationTeam: t.escalationTeam, escalatedAt: iso(t.escalatedAt),
    escalationReason: t.escalationReason, duplicateOfId: t.duplicateOfId,
    firstResponseAt: iso(t.firstResponseAt), rowVersion: t.version,
    unread: Boolean(t.lastRequesterMessageAt && (!t.agentLastReadAt || t.lastRequesterMessageAt > t.agentLastReadAt)),
  };
}
function messageDto(m: {
  id: string; authorId: string | null; authorKind: string; body: string;
  kind: string; noteKind: string | null; internal: boolean; editedAt: Date | null;
  createdAt: Date; author?: { name: string } | null;
  attachments?: { id: string; fileName: string; mimeType: string; sizeBytes: number }[];
}, viewer: "requester" | "agent") {
  return {
    id: m.id, body: m.body, kind: m.kind, noteKind: m.noteKind,
    internal: m.internal,
    author: viewer === "requester"
      ? (m.authorKind === "agent" ? "Support" : m.authorKind === "system" ? "System" : "You")
      : (m.author?.name ?? (m.authorKind === "guest" ? "Guest requester" : m.authorKind)),
    authorKind: m.authorKind, editedAt: iso(m.editedAt), createdAt: iso(m.createdAt),
    attachments: (m.attachments ?? []).map((a) => ({
      id: a.id, fileName: a.fileName, mimeType: a.mimeType, sizeBytes: a.sizeBytes,
    })),
  };
}

async function ticketEvent(
  tx: Prisma.TransactionClient, ticketId: string,
  input: { actorId?: string | null; actorKind: string; type: string; fromStatus?: string | null; toStatus?: string | null; metadata?: unknown },
) {
  await tx.supportTicketEvent.create({
    data: {
      ticketId, actorId: input.actorId ?? null, actorKind: input.actorKind,
      type: input.type, fromStatus: input.fromStatus ?? null, toStatus: input.toStatus ?? null,
      metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

async function notifyRequester(tx: Prisma.TransactionClient, t: Ticket, text: string, dedupe: string) {
  if (!t.requesterId) return; // guest: no account inbox; email only when provider configured
  await notifyTx(tx, {
    userId: t.requesterId,
    type: t.category === "security" ? "security.support" : "support.ticket",
    text, href: "/info/support", dedupeKey: dedupe,
  });
}
async function notifyUser(tx: Prisma.TransactionClient, userId: string | null, text: string, dedupe: string) {
  if (!userId) return;
  await notifyTx(tx, { userId, type: "support.ticket", text, href: "/admin", dedupeKey: dedupe });
}

/** Requester scope: owner session or guest recovery token. 404 hides existence. */
async function requesterTicket(req: Request, id: string): Promise<Ticket> {
  const ticket = await db.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new NotFoundError("TICKET_NOT_FOUND", "Ticket not found.");
  if (req.user && ticket.requesterId === req.user.id) return ticket;
  const token = String(req.headers["x-guest-token"] ?? "");
  if (
    ticket.guestEmail && token && guestTokenMatches(token, ticket.guestTokenHash)
    && ticket.guestTokenExpiresAt && ticket.guestTokenExpiresAt > new Date()
  ) return ticket;
  throw new NotFoundError("TICKET_NOT_FOUND", "Ticket not found.");
}

/** Agent scope: full support.read, or Limited read_limited = assigned only. */
function agentScope(actor: AdminActor): Prisma.SupportTicketWhereInput | null {
  if (hasPermission(actor, "admin.support.read")) return {};
  if (hasPermission(actor, "admin.support.read_limited")) return { assigneeId: actor.userId };
  return null;
}
async function agentTicket(actor: AdminActor, id: string) {
  const scope = agentScope(actor);
  if (!scope) throw new ForbiddenError("ADMIN_FORBIDDEN", "Support permission required.");
  const ticket = await db.supportTicket.findFirst({
    where: { id, ...scope },
    include: {
      requester: { select: { name: true, email: true } },
      assignee: { select: { name: true } },
    },
  });
  if (!ticket) throw new NotFoundError("TICKET_NOT_FOUND", "Ticket not found in your scope.");
  return ticket;
}
function assertAgentWrite(actor: AdminActor) {
  if (!hasPermission(actor, "admin.support.write") && !hasPermission(actor, "admin.support.write_limited"))
    throw new ForbiddenError("ADMIN_FORBIDDEN", "Support write permission required.");
}

/** Assignable agents = holders of support read/write (full or limited) or legacy admin. */
async function isAssignableAgent(userId: string): Promise<boolean> {
  const actor = await loadAdminActor({ id: userId });
  return hasPermission(actor, "admin.support.read")
    || hasPermission(actor, "admin.support.write")
    || hasPermission(actor, "admin.support.read_limited");
}

// ---------- Create (signed-in or guest) ----------
const createBody = z.object({
  subject: safeText(300).min(3),
  category: z.enum(TICKET_CATEGORIES).default("other"),
  priority: z.enum(TICKET_PRIORITIES).default("normal"),
  message: safeText(8000).min(10),
  pageUrl: z.string().max(500).regex(/^(\/|https?:\/\/)/).optional(),
  browser: safeText(120).optional(),
  os: safeText(120).optional(),
  expectedBehavior: safeText(4000).optional(),
  actualBehavior: safeText(4000).optional(),
  stepsToReproduce: safeText(4000).optional(),
  guestEmail: z.string().email().max(200).optional(),
  guestName: safeText(120).optional(),
  idempotencyKey: z.string().min(8).max(200).optional(),
}).strict();

router.post("/api/v1/support/tickets", optionalAuth, ticketCreateLimit, asyncHandler(async (req, res) => {
  const body = parse(createBody, req.body);
  const userId = req.user?.id ?? null;
  if (!userId && !body.guestEmail)
    throw new ValidationError("GUEST_EMAIL_REQUIRED", "Guests must provide an email for ticket recovery, or sign in.");
  if ((body.category === "bug") && !body.actualBehavior && !body.stepsToReproduce)
    throw new ValidationError("BUG_DETAILS_REQUIRED", "Bug reports need actual behaviour or steps to reproduce.");
  if (body.idempotencyKey) {
    const existing = await db.supportTicket.findUnique({ where: { idempotencyKey: body.idempotencyKey } });
    if (existing && ((userId && existing.requesterId === userId) || (!userId && existing.guestEmail === body.guestEmail))) {
      res.json({ item: requesterDto(existing), duplicate: true });
      return;
    }
    if (existing) throw new ConflictError("IDEMPOTENCY_CONFLICT", "Idempotency key already used.");
  }
  // Duplicate guard: same owner + subject + category within a UTC day.
  const day = new Date().toISOString().slice(0, 10);
  const dedupeKey = createHash("sha256")
    .update(`${userId ?? body.guestEmail}:${body.category}:${body.subject.toLowerCase().trim()}:${day}`)
    .digest("hex");
  const guest = userId ? null : newGuestToken();
  try {
    const ticket = await db.$transaction(async (tx) => {
      const created = await tx.supportTicket.create({
        data: {
          publicId: publicId("SUP"),
          requesterId: userId,
          guestEmail: userId ? null : body.guestEmail,
          guestName: userId ? null : (body.guestName ?? null),
          guestTokenHash: guest?.hash ?? null,
          guestTokenExpiresAt: guest ? new Date(Date.now() + GUEST_TOKEN_TTL_MS) : null,
          subject: body.subject, category: body.category, priority: body.priority,
          status: "OPEN", pageUrl: body.pageUrl ?? null,
          browser: body.browser ?? null, os: body.os ?? null,
          expectedBehavior: body.expectedBehavior ?? null,
          actualBehavior: body.actualBehavior ?? null,
          stepsToReproduce: body.stepsToReproduce ?? null,
          dedupeKey, idempotencyKey: body.idempotencyKey ?? null,
          lastRequesterMessageAt: new Date(),
        },
      });
      await tx.supportTicketMessage.create({
        data: {
          ticketId: created.id, authorId: userId,
          authorKind: userId ? "user" : "guest", body: body.message,
        },
      });
      await ticketEvent(tx, created.id, {
        actorId: userId, actorKind: userId ? "user" : "guest",
        type: "created", toStatus: "OPEN", metadata: { category: body.category },
      });
      return created;
    });
    let emailSent = false;
    if (guest && body.guestEmail) {
      emailSent = await sendTransactionalEmail(
        body.guestEmail,
        `Your Aptiverse support ticket ${ticket.publicId}`,
        `Ticket ${ticket.publicId} was created. Keep this recovery token to view and reply: ${guest.token}\nIt expires in 30 days. Do not share it.`,
      );
    }
    res.status(201).json({
      item: requesterDto(ticket),
      confirmation: `Ticket ${ticket.publicId} created. Support replies appear in this conversation; no response-time promise is made.`,
      ...(guest ? {
        guestToken: guest.token,
        guestTokenNote: emailSent
          ? "Recovery token emailed and shown once here. Store it safely."
          : "Email delivery is not configured, so this recovery token is shown only once here. Store it safely — without it, guest access cannot be recovered.",
        emailSent,
      } : {}),
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const existing = await db.supportTicket.findUnique({ where: { dedupeKey } });
      if (existing) {
        res.json({
          item: requesterDto(existing), duplicate: true,
          message: "A similar ticket was already created today; your existing ticket stands.",
        });
        return;
      }
    }
    throw err;
  }
}));

router.get("/api/v1/support/tickets/mine", requireAuth, asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const where = { requesterId: req.user!.id };
  const [total, rows] = await Promise.all([
    db.supportTicket.count({ where }),
    db.supportTicket.findMany({
      where, orderBy: { updatedAt: "desc" }, skip, take: limit,
      include: { satisfaction: { select: { rating: true } } },
    }),
  ]);
  res.json({
    items: rows.map((t) => requesterDto(t, { satisfactionRating: t.satisfaction?.rating ?? null })),
    meta: pageMeta(total, page, limit),
  });
}));

router.get("/api/v1/support/tickets/:id", optionalAuth, guestLimit, asyncHandler(async (req, res) => {
  const ticket = await requesterTicket(req, String(req.params.id));
  const [messages, events, satisfaction] = await Promise.all([
    db.supportTicketMessage.findMany({
      where: { ticketId: ticket.id, internal: false },
      orderBy: { createdAt: "asc" }, take: 200,
      include: {
        author: { select: { name: true } },
        attachments: { where: { status: "active" }, select: { id: true, fileName: true, mimeType: true, sizeBytes: true } },
      },
    }),
    db.supportTicketEvent.findMany({
      where: { ticketId: ticket.id }, orderBy: { createdAt: "asc" }, take: 100,
    }),
    db.supportTicketSatisfaction.findUnique({ where: { ticketId: ticket.id } }),
  ]);
  await db.supportTicket.update({
    where: { id: ticket.id }, data: { requesterLastReadAt: new Date() },
  }).catch(() => {});
  res.json({
    item: requesterDto(ticket, {
      messages: messages.map((m) => messageDto(m, "requester")),
      // Public timeline: lifecycle only, no internal metadata/actors.
      events: events
        .filter((e) => ["created", "status_changed", "resolved", "closed", "reopened", "assigned"].includes(e.type))
        .map((e) => ({ type: e.type, toStatus: e.toStatus, at: iso(e.createdAt) })),
      satisfaction: satisfaction
        ? { rating: satisfaction.rating, comment: satisfaction.comment, at: iso(satisfaction.createdAt) }
        : null,
    }),
  });
}));

router.post("/api/v1/support/tickets/:id/messages", optionalAuth, guestLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ message: safeText(8000).min(1) }).strict(), req.body);
  const ticket = await requesterTicket(req, String(req.params.id));
  if (ticket.status === "CLOSED")
    throw new ConflictError("TICKET_CLOSED", "This ticket is closed. Reopen it before replying.");
  const reopening = ticket.status === "RESOLVED";
  const updated = await db.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id, authorId: req.user?.id ?? null,
        authorKind: req.user ? "user" : "guest", body: body.message,
      },
    });
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: reopening ? "OPEN" : (ticket.status === "WAITING_USER" ? "IN_PROGRESS" : ticket.status),
        ...(reopening ? { reopenedCount: { increment: 1 }, resolvedAt: null } : {}),
        lastRequesterMessageAt: new Date(), version: { increment: 1 },
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: req.user?.id ?? null, actorKind: req.user ? "user" : "guest",
      type: reopening ? "reopened" : "requester_reply",
      fromStatus: ticket.status, toStatus: row.status,
    });
    await notifyUser(tx, ticket.assigneeId,
      `Requester replied on ticket ${ticket.publicId}.`,
      `support-reply-${message.id}`);
    return row;
  });
  res.status(201).json({ item: requesterDto(updated) });
}));

router.post("/api/v1/support/tickets/:id/reopen", optionalAuth, guestLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({ reason: safeText(2000).min(3) }).strict(), req.body);
  const ticket = await requesterTicket(req, String(req.params.id));
  if (!["RESOLVED", "CLOSED"].includes(ticket.status))
    throw new ConflictError("NOT_REOPENABLE", "Only resolved or closed tickets can be reopened.");
  const updated = await db.$transaction(async (tx) => {
    await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id, authorId: req.user?.id ?? null,
        authorKind: req.user ? "user" : "guest", body: `Reopened: ${body.reason}`,
      },
    });
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: "OPEN", resolvedAt: null, closedAt: null,
        reopenedCount: { increment: 1 }, lastRequesterMessageAt: new Date(),
        version: { increment: 1 },
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: req.user?.id ?? null, actorKind: req.user ? "user" : "guest",
      type: "reopened", fromStatus: ticket.status, toStatus: "OPEN",
    });
    await notifyUser(tx, ticket.assigneeId,
      `Ticket ${ticket.publicId} was reopened by the requester.`,
      `support-reopen-${ticket.id}-${row.reopenedCount}`);
    return row;
  });
  res.json({ item: requesterDto(updated) });
}));

router.post("/api/v1/support/tickets/:id/close", optionalAuth, guestLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const ticket = await requesterTicket(req, String(req.params.id));
  if (ticket.status === "CLOSED") return res.json({ item: requesterDto(ticket) });
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: { status: "CLOSED", closedAt: new Date(), version: { increment: 1 } },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: req.user?.id ?? null, actorKind: req.user ? "user" : "guest",
      type: "closed", fromStatus: ticket.status, toStatus: "CLOSED",
      metadata: { by: "requester" },
    });
    return row;
  });
  res.json({ item: requesterDto(updated) });
}));

router.post("/api/v1/support/tickets/:id/satisfaction", optionalAuth, guestLimit, sensitiveRateLimit, asyncHandler(async (req, res) => {
  const body = parse(z.object({
    rating: z.number().int().min(1).max(5), comment: safeText(2000).default(""),
  }).strict(), req.body);
  const ticket = await requesterTicket(req, String(req.params.id));
  if (!["RESOLVED", "CLOSED"].includes(ticket.status))
    throw new ConflictError("NOT_RESOLVED", "Satisfaction can be recorded after resolution.");
  const row = await db.$transaction(async (tx) => {
    const saved = await tx.supportTicketSatisfaction.upsert({
      where: { ticketId: ticket.id },
      update: { rating: body.rating, comment: body.comment },
      create: {
        ticketId: ticket.id, userId: req.user?.id ?? null,
        rating: body.rating, comment: body.comment,
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: req.user?.id ?? null, actorKind: req.user ? "user" : "guest",
      type: "satisfaction_recorded", metadata: { rating: body.rating },
    });
    return saved;
  });
  res.json({ item: { rating: row.rating, comment: row.comment, at: iso(row.createdAt) } });
}));

// ---------- Attachments (private, authorized download) ----------
async function storeAttachment(
  ticket: Ticket, uploaderId: string | null, uploaderKind: string,
  name: string, bytes: Buffer, messageId: string | null,
) {
  const validated = validateAttachment(name, bytes);
  const storageKey = newStorageKey(validated.extension);
  await localMediaStorage.put(storageKey, bytes);
  try {
    return await db.supportTicketAttachment.create({
      data: {
        ticketId: ticket.id, messageId, uploaderId, uploaderKind,
        fileName: validated.fileName, mimeType: validated.mimeType,
        sizeBytes: bytes.length, storageKey, sha256: validated.sha256,
        retentionUntil: new Date(Date.now() + 365 * 24 * 3600_000),
      },
    });
  } catch (err) {
    await localMediaStorage.delete(storageKey).catch(() => {});
    throw err;
  }
}

router.post("/api/v1/support/tickets/:id/attachments", optionalAuth, guestLimit, sensitiveRateLimit, rawUpload, asyncHandler(async (req, res) => {
  const ticket = await requesterTicket(req, String(req.params.id));
  if (ticket.status === "CLOSED") throw new ConflictError("TICKET_CLOSED", "This ticket is closed.");
  const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const name = String(req.headers["x-file-name"] ?? "attachment");
  const count = await db.supportTicketAttachment.count({ where: { ticketId: ticket.id, status: "active" } });
  if (count >= 20) throw new ConflictError("ATTACHMENT_LIMIT", "A ticket can hold at most 20 attachments.");
  const row = await storeAttachment(ticket, req.user?.id ?? null, req.user ? "user" : "guest", name, bytes, null);
  await db.supportTicketEvent.create({
    data: {
      ticketId: ticket.id, actorId: req.user?.id ?? null,
      actorKind: req.user ? "user" : "guest", type: "attachment_added",
      metadata: { fileName: row.fileName, sizeBytes: row.sizeBytes },
    },
  }).catch(() => {});
  res.status(201).json({
    item: { id: row.id, fileName: row.fileName, mimeType: row.mimeType, sizeBytes: row.sizeBytes },
    warning: "Do not attach passwords, tokens or unrelated personal data. Attachments are private to you and scoped support staff.",
  });
}));

router.get("/api/v1/support/tickets/:id/attachments/:attachmentId", optionalAuth, guestLimit, asyncHandler(async (req, res) => {
  const attachment = await db.supportTicketAttachment.findUnique({
    where: { id: String(req.params.attachmentId) },
  });
  if (!attachment || attachment.ticketId !== String(req.params.id) || attachment.status !== "active")
    throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  // Authorize as requester (owner/guest token) or scoped agent.
  let authorized = false;
  try {
    await requesterTicket(req, attachment.ticketId);
    authorized = true;
  } catch { /* fall through to agent scope */ }
  if (!authorized && req.user) {
    const actor = await loadAdminActor(req.user);
    const scope = agentScope(actor);
    if (scope) {
      const ticket = await db.supportTicket.findFirst({
        where: { id: attachment.ticketId, ...scope }, select: { id: true },
      });
      authorized = Boolean(ticket);
    }
  }
  if (!authorized) throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment not found.");
  const bytes = await localMediaStorage.get(attachment.storageKey);
  if (!bytes) throw new NotFoundError("ATTACHMENT_NOT_FOUND", "Attachment file is unavailable.");
  res.setHeader("Content-Type", attachment.mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${attachment.fileName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(bytes);
}));

// ---------- Admin agent workspace ----------
router.get(`${A}/support/tickets`, ...guard("admin.support.read", "admin.support.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const scope = agentScope(actor)!;
  const q = parse(z.object({
    status: z.enum(TICKET_STATUSES).optional(),
    category: z.enum(TICKET_CATEGORIES).optional(),
    priority: z.enum(TICKET_PRIORITIES).optional(),
    assignee: z.string().max(128).default("any"),
    q: z.string().max(200).optional(),
  }).passthrough(), req.query);
  const { page, limit, skip } = pageParams(req.query as Record<string, unknown>);
  const where: Prisma.SupportTicketWhereInput = {
    ...scope,
    ...(q.status ? { status: q.status } : {}),
    ...(q.category ? { category: q.category } : {}),
    ...(q.priority ? { priority: q.priority } : {}),
    ...(q.assignee === "me" ? { assigneeId: actor.userId } : {}),
    ...(q.assignee === "unassigned" ? { assigneeId: null } : {}),
    ...(q.assignee !== "any" && q.assignee !== "me" && q.assignee !== "unassigned"
      ? { assigneeId: q.assignee } : {}),
    ...(q.q ? {
      OR: [
        { subject: { contains: q.q, mode: "insensitive" } },
        { publicId: { contains: q.q, mode: "insensitive" } },
      ],
    } : {}),
  };
  const [total, rows, byStatus] = await Promise.all([
    db.supportTicket.count({ where }),
    db.supportTicket.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "asc" }],
      skip, take: limit,
      include: {
        requester: { select: { name: true, email: true } },
        assignee: { select: { name: true } },
        _count: { select: { messages: true, attachments: true } },
      },
    }),
    db.supportTicket.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
  ]);
  res.json({
    items: rows.map((t) => ({
      ...agentDto(t), messageCount: t._count.messages, attachmentCount: t._count.attachments,
    })),
    counts: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
    scope: hasPermission(actor, "admin.support.read") ? "full" : "assigned-only",
    meta: pageMeta(total, page, limit),
  });
}));

router.get(`${A}/support/agents`, ...guard("admin.support.read", "admin.support.read_limited"), asyncHandler(async (_req, res) => {
  const assignments = await db.platformRoleAssignment.findMany({
    where: {
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      role: {
        permissions: {
          some: { permission: { key: { in: ["admin.support.read", "admin.support.write", "admin.support.read_limited"] } } },
        },
      },
    },
    include: { user: { select: { id: true, name: true } }, role: { select: { key: true } } },
    take: 200,
  });
  const byUser = new Map<string, { id: string; name: string; roles: string[]; openTickets: number }>();
  for (const a of assignments) {
    const entry = byUser.get(a.user.id) ?? { id: a.user.id, name: a.user.name, roles: [], openTickets: 0 };
    entry.roles.push(a.role.key);
    byUser.set(a.user.id, entry);
  }
  const workloads = await db.supportTicket.groupBy({
    by: ["assigneeId"],
    where: { assigneeId: { in: [...byUser.keys()] }, status: { in: [...ACTIVE_TICKET_STATUSES] } },
    _count: { _all: true },
  });
  for (const w of workloads) {
    if (w.assigneeId && byUser.has(w.assigneeId)) byUser.get(w.assigneeId)!.openTickets = w._count._all;
  }
  res.json({ items: [...byUser.values()] });
}));

router.get(`${A}/support/tickets/:id`, ...guard("admin.support.read", "admin.support.read_limited"), asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const ticket = await agentTicket(actor, String(req.params.id));
  const [messages, events, assignments, attachments, satisfaction] = await Promise.all([
    db.supportTicketMessage.findMany({
      where: { ticketId: ticket.id }, orderBy: { createdAt: "asc" }, take: 300,
      include: {
        author: { select: { name: true } },
        attachments: { where: { status: "active" }, select: { id: true, fileName: true, mimeType: true, sizeBytes: true } },
      },
    }),
    db.supportTicketEvent.findMany({
      where: { ticketId: ticket.id }, orderBy: { createdAt: "asc" }, take: 200,
    }),
    db.supportTicketAssignment.findMany({
      where: { ticketId: ticket.id }, orderBy: { createdAt: "asc" }, take: 100,
    }),
    db.supportTicketAttachment.findMany({
      where: { ticketId: ticket.id, status: "active" }, orderBy: { createdAt: "asc" },
      select: { id: true, fileName: true, mimeType: true, sizeBytes: true, uploaderKind: true, createdAt: true },
    }),
    db.supportTicketSatisfaction.findUnique({ where: { ticketId: ticket.id } }),
  ]);
  await db.supportTicket.update({
    where: { id: ticket.id }, data: { agentLastReadAt: new Date() },
  }).catch(() => {});
  res.json({
    item: {
      ...agentDto(ticket),
      messages: messages.map((m) => messageDto(m, "agent")),
      events: events.map((e) => ({
        id: e.id, type: e.type, actorKind: e.actorKind, actorId: e.actorId,
        fromStatus: e.fromStatus, toStatus: e.toStatus, metadata: e.metadata, at: iso(e.createdAt),
      })),
      assignments: assignments.map((a) => ({
        id: a.id, action: a.action, assigneeId: a.assigneeId,
        previousAssigneeId: a.previousAssigneeId, assignedById: a.assignedById,
        reason: a.reason, at: iso(a.createdAt),
      })),
      attachments: attachments.map((a) => ({ ...a, createdAt: iso(a.createdAt) })),
      satisfaction: satisfaction
        ? { rating: satisfaction.rating, comment: satisfaction.comment, at: iso(satisfaction.createdAt) }
        : null,
    },
  });
}));

router.post(`${A}/support/tickets/:id/messages`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const body = parse(z.object({ message: safeText(8000).min(1) }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  if (["RESOLVED", "CLOSED"].includes(ticket.status))
    throw new ConflictError("TICKET_RESOLVED", "Reopen the ticket before replying.");
  const updated = await db.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: { ticketId: ticket.id, authorId: actor.userId, authorKind: "agent", body: body.message },
    });
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: "WAITING_USER",
        firstResponseAt: ticket.firstResponseAt ?? new Date(),
        lastAgentMessageAt: new Date(),
        assigneeId: ticket.assigneeId ?? actor.userId,
        version: { increment: 1 },
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: "agent_reply",
      fromStatus: ticket.status, toStatus: "WAITING_USER",
    });
    await notifyRequester(tx, ticket,
      `Support replied on ticket ${ticket.publicId}.`, `support-agent-reply-${message.id}`);
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.replied", targetType: "support_ticket", targetId: ticket.id,
      after: { status: row.status }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: agentDto(updated) });
}));

router.post(`${A}/support/tickets/:id/notes`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const body = parse(z.object({
    body: safeText(8000).min(1), noteKind: z.enum(NOTE_KINDS).default("general"),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  const note = await db.$transaction(async (tx) => {
    const row = await tx.supportTicketMessage.create({
      data: {
        ticketId: ticket.id, authorId: actor.userId, authorKind: "agent",
        body: body.body, internal: true, kind: "internal_note", noteKind: body.noteKind,
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: "internal_note_added",
      metadata: { noteKind: body.noteKind },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.note_added", targetType: "support_ticket", targetId: ticket.id,
      after: { noteKind: body.noteKind }, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.status(201).json({ item: messageDto(note, "agent") });
}));

router.patch(`${A}/support/tickets/:id/notes/:messageId`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const body = parse(z.object({ body: safeText(8000).min(1) }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  const note = await db.supportTicketMessage.findFirst({
    where: { id: String(req.params.messageId), ticketId: ticket.id, kind: "internal_note" },
  });
  if (!note) throw new NotFoundError("NOTE_NOT_FOUND", "Internal note not found.");
  if (note.authorId !== actor.userId && !hasPermission(actor, "admin.support.assign"))
    throw new ForbiddenError("NOTE_NOT_OWN", "Only the note author (or an assign-authorized admin) can edit this note.");
  const updated = await db.$transaction(async (tx) => {
    await tx.supportTicketMessageRevision.create({
      data: { messageId: note.id, editorId: actor.userId, previousBody: note.body },
    });
    const row = await tx.supportTicketMessage.update({
      where: { id: note.id },
      data: { body: body.body, editedAt: new Date(), version: { increment: 1 } },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.note_edited", targetType: "support_ticket", targetId: ticket.id,
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: messageDto(updated, "agent") });
}));

router.post(`${A}/support/tickets/:id/assign`, ...guard("admin.support.write", "admin.support.assign"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    assigneeId: z.string().max(128).nullable(),
    reason: safeText(1000).default(""),
    expectedVersion: z.number().int().min(1).optional(),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  if (body.assigneeId === "me") body.assigneeId = actor.userId;
  if (body.expectedVersion && body.expectedVersion !== ticket.version)
    throw new ConflictError("VERSION_CONFLICT", "Ticket changed since you loaded it; reload and retry.");
  const canAssignOthers = hasPermission(actor, "admin.support.assign");
  // Limited (Support): claim unassigned for self, release own. Never others.
  if (!canAssignOthers) {
    const claimSelf = body.assigneeId === actor.userId && !ticket.assigneeId;
    const releaseOwn = body.assigneeId === null && ticket.assigneeId === actor.userId;
    if (!claimSelf && !releaseOwn)
      throw new ForbiddenError("ASSIGN_LIMITED", "Support assignment is limited to claiming unassigned tickets and releasing your own. Assigning others needs admin.support.assign.");
  }
  if (body.assigneeId && !(await isAssignableAgent(body.assigneeId)))
    throw new ValidationError("ASSIGNEE_NOT_AGENT", "Assignee must hold a support role.");
  if (body.assigneeId === ticket.assigneeId)
    return res.json({ item: agentDto(ticket), unchanged: true });
  const action = !ticket.assigneeId && body.assigneeId ? "claim"
    : ticket.assigneeId && !body.assigneeId ? "release" : "reassign";
  const updated = await db.$transaction(async (tx) => {
    // Atomic claim: only one concurrent claimer wins the unassigned ticket.
    const claimed = await tx.supportTicket.updateMany({
      where: {
        id: ticket.id,
        ...(action === "claim" ? { assigneeId: null } : {}),
        version: ticket.version,
      },
      data: {
        assigneeId: body.assigneeId,
        status: body.assigneeId && ticket.status === "OPEN" ? "ASSIGNED"
          : !body.assigneeId && ticket.status === "ASSIGNED" ? "OPEN" : ticket.status,
        version: { increment: 1 },
      },
    });
    if (claimed.count === 0)
      throw new ConflictError("ASSIGNMENT_CONFLICT", "Ticket was assigned or changed concurrently; reload.");
    await tx.supportTicketAssignment.create({
      data: {
        ticketId: ticket.id, assigneeId: body.assigneeId,
        previousAssigneeId: ticket.assigneeId, assignedById: actor.userId,
        action, reason: body.reason,
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: `assignment_${action}`,
      metadata: { assigneeId: body.assigneeId },
    });
    await notifyUser(tx, body.assigneeId,
      `Ticket ${ticket.publicId} was assigned to you.`,
      `support-assign-${ticket.id}-${ticket.version + 1}`);
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.assigned", targetType: "support_ticket", targetId: ticket.id,
      before: { assigneeId: ticket.assigneeId }, after: { assigneeId: body.assigneeId, action },
      reason: body.reason || null, requestId: req.requestId, ip: req.ip,
    });
    return tx.supportTicket.findUniqueOrThrow({
      where: { id: ticket.id },
      include: { requester: { select: { name: true, email: true } }, assignee: { select: { name: true } } },
    });
  });
  res.json({ item: agentDto(updated) });
}));

router.post(`${A}/support/tickets/:id/status`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const body = parse(z.object({
    status: z.enum(TICKET_STATUSES),
    reason: safeText(2000).default(""),
    resolutionSummary: safeText(4000).optional(),
    expectedVersion: z.number().int().min(1).optional(),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  if (body.expectedVersion && body.expectedVersion !== ticket.version)
    throw new ConflictError("VERSION_CONFLICT", "Ticket changed since you loaded it; reload and retry.");
  if (body.status !== ticket.status && !canTransitionTicket(ticket.status, body.status))
    throw new ConflictError("INVALID_TRANSITION", `Cannot move a ticket from ${ticket.status} to ${body.status}.`);
  if (body.status === "RESOLVED" && !(body.resolutionSummary ?? ticket.resolutionSummary))
    throw new ValidationError("RESOLUTION_SUMMARY_REQUIRED", "Resolving requires a resolution summary for the requester.");
  if (["CLOSED", "OPEN"].includes(body.status) && ticket.status !== body.status && body.reason.length < 3)
    throw new ValidationError("REASON_REQUIRED", "Closing or reopening requires a reason.");
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: body.status,
        ...(body.resolutionSummary ? { resolutionSummary: body.resolutionSummary } : {}),
        ...(body.status === "RESOLVED" ? { resolvedAt: new Date() } : {}),
        ...(body.status === "CLOSED" ? { closedAt: new Date() } : {}),
        ...(body.status === "OPEN" && ["RESOLVED", "CLOSED"].includes(ticket.status)
          ? { resolvedAt: null, closedAt: null, reopenedCount: { increment: 1 } } : {}),
        version: { increment: 1 },
      },
      include: { requester: { select: { name: true, email: true } }, assignee: { select: { name: true } } },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent",
      type: body.status === "RESOLVED" ? "resolved" : body.status === "CLOSED" ? "closed"
        : body.status === "OPEN" ? "reopened" : "status_changed",
      fromStatus: ticket.status, toStatus: body.status,
      metadata: body.reason ? { reason: body.reason.slice(0, 500) } : undefined,
    });
    if (["RESOLVED", "CLOSED"].includes(body.status)) {
      await notifyRequester(tx, ticket,
        `Ticket ${ticket.publicId} was ${body.status.toLowerCase()}.`,
        `support-status-${ticket.id}-${row.version}`);
    }
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.status_changed", targetType: "support_ticket", targetId: ticket.id,
      before: { status: ticket.status }, after: { status: body.status },
      reason: body.reason || null, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: agentDto(updated) });
}));

router.post(`${A}/support/tickets/:id/escalate`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const body = parse(z.object({
    team: z.enum(ESCALATION_TEAMS),
    reason: safeText(2000).min(10),
    assigneeId: z.string().max(128).optional(),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  if (["RESOLVED", "CLOSED"].includes(ticket.status))
    throw new ConflictError("TICKET_RESOLVED", "Resolved or closed tickets cannot be escalated.");
  if (body.assigneeId && !(await isAssignableAgent(body.assigneeId)))
    throw new ValidationError("ASSIGNEE_NOT_AGENT", "Escalation assignee must hold a support role.");
  // Escalation is a routing decision only: it never creates a moderation
  // case, enforcement or suspension by itself.
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        escalationTeam: body.team, escalatedAt: new Date(),
        escalatedById: actor.userId, escalationReason: body.reason,
        status: "WAITING_INTERNAL",
        ...(body.assigneeId ? { assigneeId: body.assigneeId } : {}),
        version: { increment: 1 },
      },
      include: { requester: { select: { name: true, email: true } }, assignee: { select: { name: true } } },
    });
    await tx.supportTicketAssignment.create({
      data: {
        ticketId: ticket.id, assigneeId: body.assigneeId ?? ticket.assigneeId,
        previousAssigneeId: ticket.assigneeId, assignedById: actor.userId,
        action: "escalate", reason: body.reason,
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: "escalated",
      fromStatus: ticket.status, toStatus: "WAITING_INTERNAL",
      metadata: { team: body.team },
    });
    await notifyUser(tx, body.assigneeId ?? null,
      `Ticket ${ticket.publicId} was escalated to ${body.team}.`,
      `support-escalate-${ticket.id}-${row.version}`);
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.escalated", targetType: "support_ticket", targetId: ticket.id,
      after: { team: body.team }, reason: body.reason,
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: agentDto(updated) });
}));

router.post(`${A}/support/tickets/:id/triage`, ...guard("admin.support.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    priority: z.enum(TICKET_PRIORITIES).optional(),
    category: z.enum(TICKET_CATEGORIES).optional(),
    duplicateOfId: z.string().max(128).nullable().optional(),
    reason: safeText(1000).default(""),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  if (body.duplicateOfId) {
    if (body.duplicateOfId === ticket.id)
      throw new ValidationError("DUPLICATE_SELF", "A ticket cannot duplicate itself.");
    const target = await db.supportTicket.findUnique({ where: { id: body.duplicateOfId } });
    if (!target) throw new NotFoundError("TICKET_NOT_FOUND", "Duplicate target ticket not found.");
    // Privacy: a duplicate link never exposes the other ticket to either requester.
  }
  const updated = await db.$transaction(async (tx) => {
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        ...(body.priority ? { priority: body.priority } : {}),
        ...(body.category ? { category: body.category } : {}),
        ...(body.duplicateOfId !== undefined ? { duplicateOfId: body.duplicateOfId } : {}),
        ...(body.duplicateOfId ? { status: "CLOSED", closedAt: new Date() } : {}),
        version: { increment: 1 },
      },
      include: { requester: { select: { name: true, email: true } }, assignee: { select: { name: true } } },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: "triaged",
      fromStatus: ticket.status, toStatus: row.status,
      metadata: {
        priority: body.priority, category: body.category,
        duplicate: Boolean(body.duplicateOfId),
      },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.triaged", targetType: "support_ticket", targetId: ticket.id,
      before: { priority: ticket.priority, category: ticket.category },
      after: { priority: row.priority, category: row.category, duplicate: Boolean(body.duplicateOfId) },
      reason: body.reason || null, requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: agentDto(updated) });
}));

router.post(`${A}/support/tickets/:id/attachments`, ...guard("admin.support.write", "admin.support.write_limited"), sensitiveRateLimit, rawUpload, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  assertAgentWrite(actor);
  const ticket = await agentTicket(actor, String(req.params.id));
  const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const name = String(req.headers["x-file-name"] ?? "attachment");
  const row = await storeAttachment(ticket, actor.userId, "agent", name, bytes, null);
  res.status(201).json({
    item: { id: row.id, fileName: row.fileName, mimeType: row.mimeType, sizeBytes: row.sizeBytes },
  });
}));

/** Limited analytics for Support: operational counts only. */
router.get(`${A}/support/analytics`, ...guard("admin.support.analytics_limited", "admin.help.analytics"), asyncHandler(async (req, res) => {
  const q = parse(z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }).passthrough(), req.query);
  const since = new Date(Date.now() - q.days * 24 * 3600_000);
  const [byStatus, byCategory, created, resolved, unassigned] = await Promise.all([
    db.supportTicket.groupBy({ by: ["status"], _count: { _all: true } }),
    db.supportTicket.groupBy({ by: ["category"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.supportTicket.count({ where: { createdAt: { gte: since } } }),
    db.supportTicket.count({ where: { resolvedAt: { gte: since } } }),
    db.supportTicket.count({ where: { assigneeId: null, status: { in: [...ACTIVE_TICKET_STATUSES] } } }),
  ]);
  res.json({
    item: {
      windowDays: q.days, scope: "operational counts only (limited)",
      tickets: {
        created, resolved, unassigned,
        byStatus: Object.fromEntries(byStatus.map((t) => [t.status, t._count._all])),
        byCategory: Object.fromEntries(byCategory.map((t) => [t.category, t._count._all])),
      },
    },
  });
}));

/** Legacy B10 PATCH shape, mapped onto the B11 lifecycle (compat shim). */
router.patch(`${A}/support/tickets/:id`, ...guard("admin.support.write"), sensitiveRateLimit, asyncHandler(async (req, res) => {
  const actor = actorOf(req);
  const body = parse(z.object({
    status: z.enum(["open", "pending", "resolved", "closed", ...TICKET_STATUSES]).optional(),
    priority: z.enum(TICKET_PRIORITIES).optional(),
    assigneeId: z.string().max(128).nullable().optional(),
    message: safeText(8000).min(1).optional(),
    internal: z.boolean().default(false),
  }).strict(), req.body);
  const ticket = await agentTicket(actor, String(req.params.id));
  const mapped = body.status === "open" ? "OPEN" : body.status === "pending" ? "WAITING_USER"
    : body.status === "resolved" ? "RESOLVED" : body.status === "closed" ? "CLOSED" : body.status;
  const updated = await db.$transaction(async (tx) => {
    if (body.message) {
      await tx.supportTicketMessage.create({
        data: {
          ticketId: ticket.id, authorId: actor.userId, authorKind: "agent",
          body: body.message, internal: body.internal,
          kind: body.internal ? "internal_note" : "reply",
        },
      });
    }
    const row = await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        ...(mapped ? { status: mapped } : {}),
        ...(body.priority ? { priority: body.priority } : {}),
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
        ...(mapped === "RESOLVED" ? { resolvedAt: new Date() } : {}),
        ...(mapped === "CLOSED" ? { closedAt: new Date() } : {}),
        ...(body.message && !body.internal
          ? { lastAgentMessageAt: new Date(), firstResponseAt: ticket.firstResponseAt ?? new Date() } : {}),
        version: { increment: 1 },
      },
    });
    await ticketEvent(tx, ticket.id, {
      actorId: actor.userId, actorKind: "agent", type: "status_changed",
      fromStatus: ticket.status, toStatus: row.status, metadata: { via: "legacy_patch" },
    });
    await audit(tx, {
      actorId: actor.userId, actorRole: actor.roles[0] ?? null,
      action: "admin.support.ticket.updated", targetType: "support_ticket", targetId: ticket.id,
      before: { status: ticket.status }, after: { status: row.status, internal: body.internal },
      requestId: req.requestId, ip: req.ip,
    });
    return row;
  });
  res.json({ item: { id: updated.id, status: updated.status } });
}));
