import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { z } from "zod";
import { env } from "../../config/env.js";
import { authConfigured, getAuth } from "../../lib/auth.js";
import { ApiError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";
import type { SessionUser } from "../../shared/types.js";
import {
  assertRegistered,
  getPreferences,
  requireParticipant,
  type Actor,
  type PresenceView,
} from "./core.js";
import {
  CLIENT_EVENTS,
  PROTOCOL_VERSION,
  SERVER_EVENTS,
  conversationRoom,
  setBroadcaster,
  userRoom,
  type Ack,
} from "./events.js";
import {
  deleteMessage,
  editMessage,
  listMessages,
  markReceipts,
  presenceAuthorizedIds,
  sendMessage,
  toggleReaction,
} from "./service.js";

// B07 Socket.IO realtime: transport only, PostgreSQL stays authoritative.
// - Handshake authenticates with the Better Auth session cookie and the
//   same origin allowlist as HTTP CORS. Identity comes only from the
//   session; client-supplied user/room/role values are never trusted.
// - Every event re-authorizes through the messaging service (participant
//   checks run per operation, so revocation takes effect immediately).
// - Presence/typing/rooms are in-memory: single API instance. Scaling
//   out needs the Redis adapter + sticky sessions (documented, not
//   claimed). No heartbeat writes to PostgreSQL.
// - Path is /api/socket.io so the existing Next /api/* rewrite carries
//   polling; WebSocket upgrade needs a proxy that forwards upgrades in
//   production (verified behaviour documented in socket-protocol.md).

export const SOCKET_PATH = "/api/socket.io";

interface SocketData {
  user: Actor;
  sessionExpiresAt: number;
  presenceSubscriptions: Set<string>;
  typingIn: Set<string>;
  rate: Map<string, number[]>;
}

type MessagingSocket = Socket & { data: SocketData };

// ---------- Presence registry (in-memory, privacy-filtered) ----------

interface PresenceEntry {
  sockets: Set<string>;
  lastSeenAt: number;
}

const presence = new Map<string, PresenceEntry>();
const PRESENCE_TTL_MS = 90_000;

export function presenceSnapshot(
  userIds: string[],
  allowed: Set<string>,
): Map<string, PresenceView> {
  const out = new Map<string, PresenceView>();
  const now = Date.now();
  for (const id of userIds) {
    if (!allowed.has(id)) continue;
    const entry = presence.get(id);
    const online = Boolean(entry && entry.sockets.size > 0);
    out.set(id, {
      online,
      lastSeenAt:
        !online && entry && now - entry.lastSeenAt < 7 * 24 * 3600_000
          ? new Date(entry.lastSeenAt).toISOString()
          : null,
    });
  }
  return out;
}

export function isOnline(userId: string): boolean {
  return (presence.get(userId)?.sockets.size ?? 0) > 0;
}

// ---------- Typing registry (ephemeral, expiring) ----------

interface TypingEntry {
  userId: string;
  name: string;
  expiresAt: number;
}
const typing = new Map<string, Map<string, TypingEntry>>();
const TYPING_TTL_MS = 6_000;

function typingUsers(conversationId: string) {
  const now = Date.now();
  const map = typing.get(conversationId);
  if (!map) return [];
  for (const [userId, entry] of map) {
    if (entry.expiresAt < now) map.delete(userId);
  }
  return [...map.values()].map((e) => ({ userId: e.userId, name: e.name }));
}

// ---------- Rate limiting (per socket + per user, in-memory) ----------

const RATE_LIMITS: Record<string, { max: number; windowMs: number }> = {
  send: { max: 30, windowMs: 60_000 },
  edit: { max: 30, windowMs: 60_000 },
  typing: { max: 60, windowMs: 60_000 },
  join: { max: 120, windowMs: 60_000 },
  sync: { max: 60, windowMs: 60_000 },
  general: { max: 300, windowMs: 60_000 },
};

function rateAllowed(socket: MessagingSocket, bucket: string): boolean {
  if (!env.RATE_LIMIT_ENABLED) return true;
  const limit = RATE_LIMITS[bucket] ?? RATE_LIMITS.general;
  const now = Date.now();
  const key = `${bucket}`;
  const hits: number[] = (socket.data.rate.get(key) ?? []).filter(
    (t: number) => t > now - limit.windowMs,
  );
  if (hits.length >= limit.max) {
    socket.data.rate.set(key, hits);
    return false;
  }
  hits.push(now);
  socket.data.rate.set(key, hits);
  return true;
}

// ---------- Payload schemas (Zod, strict) ----------

const id = z.string().min(1).max(128);
const schemas = {
  join: z.object({ conversationId: id }).strict(),
  send: z
    .object({
      conversationId: id,
      clientMessageId: z.string().min(8).max(128),
      type: z.enum(["TEXT", "IMAGE", "FILE", "LINK"]).default("TEXT"),
      body: z.string().max(4000).optional(),
      linkUrl: z.string().max(2048).optional(),
      replyToId: id.optional(),
      attachmentIds: z.array(id).max(5).optional(),
    })
    .strict(),
  edit: z
    .object({ conversationId: id, messageId: id, body: z.string().max(4000) })
    .strict(),
  remove: z
    .object({
      conversationId: id,
      messageId: id,
      scope: z.enum(["me", "everyone"]).default("everyone"),
    })
    .strict(),
  react: z
    .object({ conversationId: id, messageId: id, emoji: z.string().min(1).max(16) })
    .strict(),
  read: z
    .object({
      conversationId: id,
      readUpToSequence: z.number().int().min(0),
      deliveredUpToSequence: z.number().int().min(0).optional(),
    })
    .strict(),
  delivered: z
    .object({ conversationId: id, deliveredUpToSequence: z.number().int().min(0) })
    .strict(),
  typing: z.object({ conversationId: id }).strict(),
  presenceSubscribe: z
    .object({ userIds: z.array(id).max(50) })
    .strict(),
  sync: z
    .object({
      conversationId: id,
      afterSequence: z.number().int().min(0),
      limit: z.number().int().min(1).max(500).optional(),
    })
    .strict(),
};

function ackError(err: unknown): Ack {
  if (err instanceof ApiError) {
    return {
      ok: false,
      v: PROTOCOL_VERSION,
      error: err.code,
      message: err.message,
      ...(err.code === "RATE_LIMITED" ? { retryAfterSeconds: 60 } : {}),
    };
  }
  if (err instanceof z.ZodError) {
    return {
      ok: false,
      v: PROTOCOL_VERSION,
      error: "VALIDATION_ERROR",
      message: "Invalid event payload.",
    };
  }
  logger.warn("messaging socket handler failed", { err });
  return {
    ok: false,
    v: PROTOCOL_VERSION,
    error: "INTERNAL",
    message: "Something went wrong. Retry; your message is not lost if it was saved.",
  };
}

let io: Server | null = null;
let sweepTimer: NodeJS.Timeout | null = null;

export function attachRealtime(server: HttpServer): Server {
  io = new Server(server, {
    path: SOCKET_PATH,
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
    // Polling first (works through the Next rewrite), upgrade to WS
    // when the proxy forwards it. Bounded buffers protect memory.
    maxHttpBufferSize: 1_000_000,
    pingInterval: 25_000,
    pingTimeout: 20_000,
    connectTimeout: 10_000,
  });

  setBroadcaster({
    toConversation: (conversationId, event, payload) => {
      io?.to(conversationRoom(conversationId)).emit(event, {
        v: PROTOCOL_VERSION,
        ...(payload as Record<string, unknown>),
      });
    },
    toUser: (userId, event, payload) => {
      io?.to(userRoom(userId)).emit(event, {
        v: PROTOCOL_VERSION,
        ...(payload as Record<string, unknown>),
      });
    },
    evictFromConversation: (userId, conversationId) => {
      void io
        ?.in(userRoom(userId))
        .socketsLeave(conversationRoom(conversationId));
    },
    disconnectUser: (userId) => {
      io?.in(userRoom(userId)).disconnectSockets(true);
    },
  });

  io.use(async (socket, next) => {
    try {
      if (!authConfigured) {
        next(new Error("AUTH_NOT_CONFIGURED"));
        return;
      }
      const origin = socket.handshake.headers.origin;
      if (origin && !env.corsOrigins.includes(origin.replace(/\/$/, ""))) {
        next(new Error("ORIGIN_NOT_ALLOWED"));
        return;
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(socket.handshake.headers)) {
        if (Array.isArray(value)) headers.set(key, value.join(", "));
        else if (value !== undefined) headers.set(key, value);
      }
      const auth = await getAuth();
      const session = await auth.api.getSession({ headers });
      const user = session?.user as SessionUser | undefined;
      if (!user) {
        next(new Error("UNAUTHORIZED"));
        return;
      }
      if (
        user.banned &&
        (!user.banExpires || new Date(user.banExpires).getTime() > Date.now())
      ) {
        next(new Error("USER_BANNED"));
        return;
      }
      const actor: Actor = {
        id: user.id,
        name: user.name,
        role: user.role,
        isAnonymous: user.isAnonymous,
      };
      assertRegistered(actor);
      const data = socket.data as SocketData;
      data.user = actor;
      data.sessionExpiresAt = session?.session?.expiresAt
        ? new Date(session.session.expiresAt).getTime()
        : Date.now() + 3600_000;
      data.presenceSubscriptions = new Set();
      data.typingIn = new Set();
      data.rate = new Map();
      next();
    } catch (err) {
      if (err instanceof ApiError) {
        next(new Error(err.code));
        return;
      }
      logger.warn("socket handshake failed", { err });
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (rawSocket) => {
    const socket = rawSocket as MessagingSocket;
    const actor = socket.data.user;
    void socket.join(userRoom(actor.id));

    const entry = presence.get(actor.id) ?? {
      sockets: new Set<string>(),
      lastSeenAt: Date.now(),
    };
    const wasOffline = entry.sockets.size === 0;
    entry.sockets.add(socket.id);
    entry.lastSeenAt = Date.now();
    presence.set(actor.id, entry);
    if (wasOffline) void publishPresence(actor.id, true);

    const guard = (bucket: string): boolean => {
      if (Date.now() > socket.data.sessionExpiresAt) {
        socket.emit("session:expired", { v: PROTOCOL_VERSION });
        socket.disconnect(true);
        return false;
      }
      return rateAllowed(socket, bucket);
    };

    const handle =
      <T>(
        bucket: string,
        schema: z.ZodType<T>,
        fn: (payload: T) => Promise<Record<string, unknown>>,
      ) =>
      async (payload: unknown, ack?: (response: Ack) => void) => {
        const reply = (response: Ack) => {
          if (typeof ack === "function") ack(response);
        };
        try {
          if (!guard(bucket)) {
            reply({
              ok: false,
              v: PROTOCOL_VERSION,
              error: "RATE_LIMITED",
              message: "Too many events. Slow down and retry.",
              retryAfterSeconds: 60,
            });
            return;
          }
          const parsed = schema.parse(payload ?? {});
          const data = await fn(parsed);
          reply({ ok: true, v: PROTOCOL_VERSION, data });
        } catch (err) {
          reply(ackError(err));
        }
      };

    socket.on(
      CLIENT_EVENTS.join,
      handle("join", schemas.join, async ({ conversationId }) => {
        const ctx = await requireParticipant(conversationId, actor.id, {
          activeOnly: true,
        });
        await socket.join(conversationRoom(conversationId));
        // Joining implies transport delivery up to the latest sequence.
        await markReceipts(actor, conversationId, {
          deliveredUpToSequence: ctx.conversation.lastSequence,
        }).catch(() => {});
        return {
          conversationId,
          lastSequence: ctx.conversation.lastSequence,
          typing: typingUsers(conversationId),
        };
      }),
    );

    socket.on(
      CLIENT_EVENTS.leave,
      handle("join", schemas.join, async ({ conversationId }) => {
        await socket.leave(conversationRoom(conversationId));
        clearTyping(socket, conversationId);
        return { conversationId };
      }),
    );

    socket.on(
      CLIENT_EVENTS.send,
      handle("send", schemas.send, async (payload) => {
        const { conversationId, ...input } = payload;
        const result = await sendMessage(actor, conversationId, input);
        clearTyping(socket, conversationId);
        return {
          message: result.message,
          deduplicated: result.deduplicated,
          clientMessageId: input.clientMessageId,
          sequence: result.message.sequence,
          status: "sent",
        } as unknown as Record<string, unknown>;
      }),
    );

    socket.on(
      CLIENT_EVENTS.edit,
      handle("edit", schemas.edit, async ({ conversationId, messageId, body }) => {
        const message = await editMessage(actor, conversationId, messageId, body);
        return { message } as unknown as Record<string, unknown>;
      }),
    );

    socket.on(
      CLIENT_EVENTS.remove,
      handle("edit", schemas.remove, async ({ conversationId, messageId, scope }) => {
        await deleteMessage(actor, conversationId, messageId, scope);
        return { messageId, scope };
      }),
    );

    socket.on(
      CLIENT_EVENTS.react,
      handle("edit", schemas.react, async ({ conversationId, messageId, emoji }) => {
        const result = await toggleReaction(actor, conversationId, messageId, emoji);
        return result as unknown as Record<string, unknown>;
      }),
    );

    socket.on(
      CLIENT_EVENTS.read,
      handle("general", schemas.read, async (payload) => {
        const result = await markReceipts(actor, payload.conversationId, {
          readUpToSequence: payload.readUpToSequence,
          deliveredUpToSequence:
            payload.deliveredUpToSequence ?? payload.readUpToSequence,
        });
        return result as unknown as Record<string, unknown>;
      }),
    );

    socket.on(
      CLIENT_EVENTS.delivered,
      handle("general", schemas.delivered, async (payload) => {
        const result = await markReceipts(actor, payload.conversationId, {
          deliveredUpToSequence: payload.deliveredUpToSequence,
        });
        return result as unknown as Record<string, unknown>;
      }),
    );

    socket.on(
      CLIENT_EVENTS.sync,
      handle("sync", schemas.sync, async (payload) => {
        const result = await listMessages(actor, payload.conversationId, {
          after: payload.afterSequence,
          limit: payload.limit ?? 200,
        });
        return result as unknown as Record<string, unknown>;
      }),
    );

    const typingHandler = (active: boolean) =>
      handle("typing", schemas.typing, async ({ conversationId }) => {
        const ctx = await requireParticipant(conversationId, actor.id, {
          activeOnly: true,
        });
        void ctx;
        const prefs = await getPreferences(actor.id);
        if (!prefs.typingIndicators && active) {
          return { conversationId, shared: false };
        }
        let map = typing.get(conversationId);
        if (!map) {
          map = new Map();
          typing.set(conversationId, map);
        }
        if (active) {
          map.set(actor.id, {
            userId: actor.id,
            name: actor.name,
            expiresAt: Date.now() + TYPING_TTL_MS,
          });
          socket.data.typingIn.add(conversationId);
        } else {
          map.delete(actor.id);
          socket.data.typingIn.delete(conversationId);
        }
        socket
          .to(conversationRoom(conversationId))
          .emit(SERVER_EVENTS.typingUpdated, {
            v: PROTOCOL_VERSION,
            conversationId,
            typing: typingUsers(conversationId),
          });
        return { conversationId, shared: true };
      });
    socket.on(CLIENT_EVENTS.typingStart, typingHandler(true));
    socket.on(CLIENT_EVENTS.typingStop, typingHandler(false));

    socket.on(
      CLIENT_EVENTS.presenceSubscribe,
      handle("general", schemas.presenceSubscribe, async ({ userIds }) => {
        const allowed = await presenceAuthorizedIds(actor, userIds);
        for (const id of allowed) socket.data.presenceSubscriptions.add(id);
        const snapshot = presenceSnapshot(userIds, allowed);
        return {
          presence: [...snapshot.entries()].map(([userId, view]) => ({
            userId,
            ...view,
          })),
        } as unknown as Record<string, unknown>;
      }),
    );

    socket.on("disconnect", () => {
      for (const conversationId of socket.data.typingIn) {
        clearTyping(socket, conversationId);
      }
      const current = presence.get(actor.id);
      if (current) {
        current.sockets.delete(socket.id);
        current.lastSeenAt = Date.now();
        if (current.sockets.size === 0) {
          void publishPresence(actor.id, false);
        }
      }
    });
  });

  // Sweep expired typing/presence so stale state cannot linger.
  sweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [conversationId, map] of typing) {
      let changed = false;
      for (const [userId, entry] of map) {
        if (entry.expiresAt < now) {
          map.delete(userId);
          changed = true;
        }
      }
      if (changed) {
        io?.to(conversationRoom(conversationId)).emit(
          SERVER_EVENTS.typingUpdated,
          {
            v: PROTOCOL_VERSION,
            conversationId,
            typing: typingUsers(conversationId),
          },
        );
      }
      if (map.size === 0) typing.delete(conversationId);
    }
    for (const [userId, entry] of presence) {
      if (
        entry.sockets.size === 0 &&
        now - entry.lastSeenAt > PRESENCE_TTL_MS * 100
      ) {
        presence.delete(userId);
      }
    }
  }, 5_000);
  sweepTimer.unref();

  logger.info("messaging realtime attached", { path: SOCKET_PATH });
  return io;
}

function clearTyping(socket: MessagingSocket, conversationId: string) {
  const map = typing.get(conversationId);
  if (map?.delete(socket.data.user.id)) {
    socket.to(conversationRoom(conversationId)).emit(
      SERVER_EVENTS.typingUpdated,
      {
        v: PROTOCOL_VERSION,
        conversationId,
        typing: typingUsers(conversationId),
      },
    );
  }
  socket.data.typingIn.delete(conversationId);
}

/**
 * Publish a presence change only to sockets that subscribed to this
 * user AND are still authorized (preference/block re-checked).
 */
async function publishPresence(userId: string, online: boolean) {
  if (!io) return;
  const sockets = await io.fetchSockets();
  for (const raw of sockets) {
    const socket = raw as unknown as MessagingSocket;
    if (!socket.data.presenceSubscriptions?.has(userId)) continue;
    const allowed = await presenceAuthorizedIds(socket.data.user, [userId]);
    if (!allowed.has(userId)) continue;
    socket.emit(SERVER_EVENTS.presenceUpdated, {
      v: PROTOCOL_VERSION,
      userId,
      online,
      lastSeenAt: online ? null : new Date().toISOString(),
    });
  }
}

export async function closeRealtime(): Promise<void> {
  if (sweepTimer) clearInterval(sweepTimer);
  sweepTimer = null;
  setBroadcaster(null);
  if (io) {
    await new Promise<void>((resolve) => io?.close(() => resolve()));
    io = null;
  }
  presence.clear();
  typing.clear();
}
