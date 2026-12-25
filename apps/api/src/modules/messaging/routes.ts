import express, { Router, type Request } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  attachmentRateLimit,
  messageRateLimit,
  messagingSafetyRateLimit,
  searchRateLimit,
  sensitiveRateLimit,
} from "../../middleware/rate-limit.js";
import { ValidationError } from "../../shared/errors.js";
import { REPORT_CATEGORIES, type Actor } from "./core.js";
import { presenceSnapshot } from "./realtime.js";
import {
  blockUser,
  createDirect,
  createGroup,
  createReport,
  deleteDraftAttachment,
  deleteMessage,
  downloadAttachment,
  editMessage,
  getConversation,
  getConversationAvatar,
  getMessage,
  getMyPreferences,
  inviteParticipant,
  leaveConversation,
  listBlocks,
  listConversations,
  listInvitations,
  listMessages,
  listMyReports,
  listReportsForModeration,
  markReceipts,
  openApplicationConversation,
  openProjectConversation,
  openReviewConversation,
  patchConversation,
  patchMyPreferences,
  presenceAuthorizedIds,
  removeParticipant,
  resolveReport,
  respondInvitation,
  searchMessages,
  searchUsers,
  sendMessage,
  setConversationAvatar,
  setParticipantPreferences,
  setParticipantRole,
  toggleReaction,
  unblockUser,
  unreadTotal,
  uploadAttachment,
} from "./service.js";

// B07 messaging REST API. Thin handlers: Zod-validate, delegate to the
// service (shared with Socket.IO), return DTOs. Identity only from the
// Better Auth session. Base: /api/v1/messaging (+ context openers under
// /applications, /reviews, /projects per the B07 contract).

export const router = Router();

function actor(req: Request): Actor {
  const user = req.user!;
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    isAnonymous: user.isAnonymous,
  };
}

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ValidationError(
      "VALIDATION_ERROR",
      result.error.issues[0]?.message ?? "Validation failed.",
    );
  }
  return result.data;
}

const idParam = (req: Request, name = "id"): string => String(req.params[name]);

const rawUpload = express.raw({
  type: () => true,
  limit: "11mb",
});

// ---------- Conversations ----------

router.get(
  "/api/v1/messaging/conversations",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        filter: z.enum(["all", "unread", "archived", "pinned"]).optional(),
        type: z
          .enum(["DIRECT", "GROUP", "PROJECT", "REVIEW", "RECRUITMENT"])
          .optional(),
        q: z.string().max(100).optional(),
        cursor: z.string().max(500).optional(),
        limit: z.coerce.number().int().min(1).max(50).optional(),
      }),
      req.query,
    );
    res.json(await listConversations(actor(req), query));
  }),
);

router.post(
  "/api/v1/messaging/conversations",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.discriminatedUnion("type", [
        z.object({
          type: z.literal("DIRECT"),
          participantId: z.string().min(1).max(128),
          initialMessage: z
            .object({
              clientMessageId: z.string().min(8).max(128),
              body: z.string().min(1).max(4000),
            })
            .optional(),
        }),
        z.object({
          type: z.literal("GROUP"),
          title: z.string().min(2).max(120),
          description: z.string().max(500).optional(),
          participantIds: z.array(z.string().min(1).max(128)).min(1).max(20),
        }),
      ]),
      req.body,
    );
    if (body.type === "DIRECT") {
      const result = await createDirect(
        actor(req),
        body.participantId,
        body.initialMessage,
      );
      if (result.outcome === "request") {
        res.status(202).json({
          outcome: "request",
          invitationId: result.invitationId,
          message:
            "This person reviews message requests first. They can accept or decline.",
        });
        return;
      }
      res
        .status(result.created ? 201 : 200)
        .json({ outcome: "conversation", item: result.conversation });
      return;
    }
    const item = await createGroup(actor(req), body);
    res.status(201).json({ outcome: "conversation", item });
  }),
);

router.get(
  "/api/v1/messaging/conversations/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ item: await getConversation(actor(req), idParam(req)) });
  }),
);

router.patch(
  "/api/v1/messaging/conversations/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          title: z.string().min(2).max(120).optional(),
          description: z.string().max(500).optional(),
        })
        .strict(),
      req.body,
    );
    res.json({
      item: await patchConversation(actor(req), idParam(req), body),
    });
  }),
);

for (const action of ["archive", "mute", "pin"] as const) {
  router.post(
    `/api/v1/messaging/conversations/:id/${action}`,
    requireAuth,
    sensitiveRateLimit,
    asyncHandler(async (req, res) => {
      const body = parse(
        z.object({ value: z.boolean() }).strict(),
        req.body ?? {},
      );
      const input =
        action === "archive"
          ? { archived: body.value }
          : action === "mute"
            ? { muted: body.value }
            : { pinned: body.value };
      res.json({
        item: await setParticipantPreferences(actor(req), idParam(req), input),
      });
    }),
  );
}

router.post(
  "/api/v1/messaging/conversations/:id/leave",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    res.json(await leaveConversation(actor(req), idParam(req)));
  }),
);

router.post(
  "/api/v1/messaging/conversations/:id/read",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          readUpToSequence: z.number().int().min(0),
          deliveredUpToSequence: z.number().int().min(0).optional(),
        })
        .strict(),
      req.body ?? {},
    );
    res.json(
      await markReceipts(actor(req), idParam(req), {
        readUpToSequence: body.readUpToSequence,
        deliveredUpToSequence:
          body.deliveredUpToSequence ?? body.readUpToSequence,
      }),
    );
  }),
);

// ---------- Messages ----------

router.get(
  "/api/v1/messaging/conversations/:id/messages",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        cursor: z.string().max(500).optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        around: z.string().max(128).optional(),
        after: z.coerce.number().int().min(0).optional(),
      }),
      req.query,
    );
    res.json(await listMessages(actor(req), idParam(req), query));
  }),
);

router.post(
  "/api/v1/messaging/conversations/:id/messages",
  requireAuth,
  messageRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          clientMessageId: z.string().min(8).max(128),
          type: z.enum(["TEXT", "IMAGE", "FILE", "LINK"]).default("TEXT"),
          body: z.string().max(4000).optional(),
          linkUrl: z.string().max(2048).optional(),
          replyToId: z.string().min(1).max(128).optional(),
          attachmentIds: z.array(z.string().min(1).max(128)).max(5).optional(),
        })
        .strict(),
      req.body,
    );
    const result = await sendMessage(actor(req), idParam(req), body);
    res
      .status(result.deduplicated ? 200 : 201)
      .json({ item: result.message, deduplicated: result.deduplicated });
  }),
);

router.get(
  "/api/v1/messaging/conversations/:id/messages/:messageId",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      item: await getMessage(actor(req), idParam(req), idParam(req, "messageId")),
    });
  }),
);

router.patch(
  "/api/v1/messaging/conversations/:id/messages/:messageId",
  requireAuth,
  messageRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({ body: z.string().max(4000) }).strict(),
      req.body,
    );
    res.json({
      item: await editMessage(
        actor(req),
        idParam(req),
        idParam(req, "messageId"),
        body.body,
      ),
    });
  }),
);

router.delete(
  "/api/v1/messaging/conversations/:id/messages/:messageId",
  requireAuth,
  messageRateLimit,
  asyncHandler(async (req, res) => {
    const scope = parse(
      z.enum(["me", "everyone"]).default("everyone"),
      (req.body as { scope?: unknown } | undefined)?.scope ?? req.query.scope,
    );
    res.json(
      await deleteMessage(
        actor(req),
        idParam(req),
        idParam(req, "messageId"),
        scope,
      ),
    );
  }),
);

router.post(
  "/api/v1/messaging/conversations/:id/messages/:messageId/reactions",
  requireAuth,
  messageRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({ emoji: z.string().min(1).max(16) }).strict(),
      req.body,
    );
    res.json(
      await toggleReaction(
        actor(req),
        idParam(req),
        idParam(req, "messageId"),
        body.emoji,
      ),
    );
  }),
);

// ---------- Attachments & avatar ----------

router.post(
  "/api/v1/messaging/conversations/:id/attachments",
  requireAuth,
  attachmentRateLimit,
  rawUpload,
  asyncHandler(async (req, res) => {
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const fileName = String(req.headers["x-file-name"] ?? "").slice(0, 200);
    const item = await uploadAttachment(actor(req), idParam(req), bytes, fileName);
    res.status(201).json({ item });
  }),
);

router.get(
  "/api/v1/messaging/attachments/:id/download",
  requireAuth,
  asyncHandler(async (req, res) => {
    const file = await downloadAttachment(actor(req), idParam(req));
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.bytes.length));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    const safeName = file.fileName.replace(/["\r\n]/g, "");
    res.setHeader(
      "Content-Disposition",
      file.kind === "IMAGE"
        ? `inline; filename="${safeName}"`
        : `attachment; filename="${safeName}"`,
    );
    // Private bytes must never be framed/sniffed into active content.
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; sandbox",
    );
    res.send(file.bytes);
  }),
);

router.delete(
  "/api/v1/messaging/attachments/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    res.json(await deleteDraftAttachment(actor(req), idParam(req)));
  }),
);

router.post(
  "/api/v1/messaging/conversations/:id/avatar",
  requireAuth,
  attachmentRateLimit,
  rawUpload,
  asyncHandler(async (req, res) => {
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    res.json({
      item: await setConversationAvatar(actor(req), idParam(req), bytes),
    });
  }),
);

router.get(
  "/api/v1/messaging/conversations/:id/avatar",
  requireAuth,
  asyncHandler(async (req, res) => {
    const avatar = await getConversationAvatar(actor(req), idParam(req));
    res.setHeader("Content-Type", avatar.mimeType);
    res.setHeader("Content-Length", String(avatar.bytes.length));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=300");
    res.send(avatar.bytes);
  }),
);

// ---------- Participants & invitations ----------

router.post(
  "/api/v1/messaging/conversations/:id/participants",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({ userId: z.string().min(1).max(128) }).strict(),
      req.body,
    );
    res
      .status(201)
      .json(await inviteParticipant(actor(req), idParam(req), body.userId));
  }),
);

router.delete(
  "/api/v1/messaging/conversations/:id/participants/:userId",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    res.json(
      await removeParticipant(actor(req), idParam(req), idParam(req, "userId")),
    );
  }),
);

router.patch(
  "/api/v1/messaging/conversations/:id/participants/:userId",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z.object({ role: z.enum(["OWNER", "ADMIN", "MEMBER"]) }).strict(),
      req.body,
    );
    res.json({
      item: await setParticipantRole(
        actor(req),
        idParam(req),
        idParam(req, "userId"),
        body.role,
      ),
    });
  }),
);

router.get(
  "/api/v1/messaging/invitations",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await listInvitations(actor(req)));
  }),
);

router.post(
  "/api/v1/messaging/invitations/:id/accept",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    res.json(await respondInvitation(actor(req), idParam(req), true));
  }),
);

router.post(
  "/api/v1/messaging/invitations/:id/decline",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    res.json(await respondInvitation(actor(req), idParam(req), false));
  }),
);

// ---------- Search, unread, users, presence ----------

router.get(
  "/api/v1/messaging/search",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        q: z.string().min(2).max(200),
        conversationId: z.string().max(128).optional(),
        type: z
          .enum(["DIRECT", "GROUP", "PROJECT", "REVIEW", "RECRUITMENT"])
          .optional(),
        from: z.string().datetime().optional(),
        to: z.string().datetime().optional(),
        cursor: z.string().max(500).optional(),
        limit: z.coerce.number().int().min(1).max(50).optional(),
      }),
      req.query,
    );
    res.json(await searchMessages(actor(req), query));
  }),
);

router.get(
  "/api/v1/messaging/unread-count",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ unreadCount: await unreadTotal(actor(req)) });
  }),
);

router.get(
  "/api/v1/messaging/users/search",
  requireAuth,
  searchRateLimit,
  asyncHandler(async (req, res) => {
    const query = parse(z.object({ q: z.string().max(80) }), req.query);
    res.json(await searchUsers(actor(req), query.q));
  }),
);

router.get(
  "/api/v1/messaging/presence",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({ userIds: z.string().max(2000) }),
      req.query,
    );
    const ids = query.userIds.split(",").filter(Boolean).slice(0, 50);
    const allowed = await presenceAuthorizedIds(actor(req), ids);
    const snapshot = presenceSnapshot(ids, allowed);
    res.json({
      items: [...snapshot.entries()].map(([userId, view]) => ({
        userId,
        ...view,
      })),
    });
  }),
);

// ---------- Blocks, reports, preferences ----------

router.get(
  "/api/v1/messaging/blocks",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await listBlocks(actor(req)));
  }),
);

router.post(
  "/api/v1/messaging/blocks",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          userId: z.string().min(1).max(128),
          reason: z.string().max(300).optional(),
        })
        .strict(),
      req.body,
    );
    res.status(201).json(await blockUser(actor(req), body.userId, body.reason));
  }),
);

router.delete(
  "/api/v1/messaging/blocks/:userId",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    res.json(await unblockUser(actor(req), idParam(req, "userId")));
  }),
);

router.post(
  "/api/v1/messaging/reports",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          reportedUserId: z.string().min(1).max(128),
          conversationId: z.string().min(1).max(128).optional(),
          messageId: z.string().min(1).max(128).optional(),
          category: z.enum(REPORT_CATEGORIES),
          details: z.string().max(2000).optional(),
        })
        .strict(),
      req.body,
    );
    const result = await createReport(actor(req), body);
    res.status(result.deduplicated ? 200 : 201).json(result);
  }),
);

router.get(
  "/api/v1/messaging/reports/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await listMyReports(actor(req)));
  }),
);

router.get(
  "/api/v1/messaging/reports",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = parse(
      z.object({
        status: z.enum(["open", "reviewing", "actioned", "dismissed"]).optional(),
      }),
      req.query,
    );
    res.json(await listReportsForModeration(actor(req), query));
  }),
);

router.patch(
  "/api/v1/messaging/reports/:id",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const body = parse(
      z
        .object({
          status: z.enum(["reviewing", "actioned", "dismissed"]),
          resolutionNote: z.string().max(1000).optional(),
          removeMessage: z.boolean().optional(),
        })
        .strict(),
      req.body,
    );
    res.json(await resolveReport(actor(req), idParam(req), body));
  }),
);

router.get(
  "/api/v1/messaging/preferences",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ item: await getMyPreferences(actor(req)) });
  }),
);

router.patch(
  "/api/v1/messaging/preferences",
  requireAuth,
  sensitiveRateLimit,
  asyncHandler(async (req, res) => {
    const audience = z.enum(["everyone", "connections", "nobody"]);
    const body = parse(
      z
        .object({
          directMessages: audience.optional(),
          recruiterMessages: audience.optional(),
          groupInvitations: audience.optional(),
          messageRequests: z.boolean().optional(),
          presenceVisibility: audience.optional(),
          readReceipts: z.boolean().optional(),
          typingIndicators: z.boolean().optional(),
          messageNotifications: z.boolean().optional(),
        })
        .strict(),
      req.body,
    );
    res.json({ item: await patchMyPreferences(actor(req), body) });
  }),
);

// ---------- Context openers (B07 contract paths) ----------

router.post(
  "/api/v1/applications/:id/conversation",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    res.json({
      item: await openApplicationConversation(actor(req), idParam(req)),
    });
  }),
);

router.post(
  "/api/v1/reviews/:id/conversation",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    res.json({
      item: await openReviewConversation(actor(req), idParam(req)),
    });
  }),
);

router.post(
  "/api/v1/projects/:id/conversation",
  requireAuth,
  messagingSafetyRateLimit,
  asyncHandler(async (req, res) => {
    res.json({
      item: await openProjectConversation(actor(req), idParam(req)),
    });
  }),
);
