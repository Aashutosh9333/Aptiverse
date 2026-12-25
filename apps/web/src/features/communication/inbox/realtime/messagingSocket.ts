"use client";
import { API_ROUTES } from "@aptiverse/api-contracts";
import { io, type Socket } from "socket.io-client";
import { ApiError } from "@/lib/api";

// Shared Socket.IO client (protocol v1). Same-origin by default so the
// Better Auth cookie rides along through the Next /api rewrite (polling
// verified; websocket upgrade depends on the proxy — see B07 docs).
// NEXT_PUBLIC_SOCKET_ORIGIN points at the API origin directly when the
// deployment terminates websockets there. Identity is never sent: the
// server authenticates the handshake cookie and authorizes every event.

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const origin = process.env.NEXT_PUBLIC_SOCKET_ORIGIN || undefined;
    socket = io(origin, {
      path: API_ROUTES.messagingSocketPath,
      withCredentials: true,
      autoConnect: false,
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
      randomizationFactor: 0.5,
      timeout: 20000,
    });
  }
  return socket;
}

export function connectSocket(): Socket {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}

export function socketConnected(): boolean {
  return Boolean(socket?.connected);
}

interface AckOk<T> { ok: true; v: number; data: T }
interface AckErr { ok: false; v: number; error: string; message: string; retryAfterSeconds?: number }

/** Emit with ack; rejects with ApiError on server error/timeout/offline. */
export function emitAck<T>(event: string, payload: unknown, timeoutMs = 15000): Promise<T> {
  const s = getSocket();
  if (!s.connected) {
    return Promise.reject(new ApiError({ code: "NETWORK_ERROR", status: 0, message: "Realtime connection is offline." }));
  }
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new ApiError({ code: "NETWORK_ERROR", status: 0, message: "Realtime request timed out." })),
      timeoutMs,
    );
    s.emit(event, payload, (ack: AckOk<T> | AckErr) => {
      clearTimeout(timer);
      if (ack?.ok) resolve(ack.data);
      else
        reject(new ApiError({
          code: ack?.error ?? "SOCKET_ERROR",
          status: ack?.error === "RATE_LIMITED" ? 429 : 400,
          message: ack?.message ?? "Realtime request failed.",
          retryAfterSeconds: ack?.retryAfterSeconds,
        }));
    });
  });
}

export const socketEvents = {
  join: (conversationId: string) =>
    emitAck<{ conversationId: string; lastSequence: number; typing: { userId: string; name: string }[] }>(
      "conversation:join", { conversationId }),
  leave: (conversationId: string) =>
    emitAck<{ conversationId: string }>("conversation:leave", { conversationId }).catch(() => undefined),
  send: (payload: Record<string, unknown>) =>
    emitAck<{ message: unknown; deduplicated: boolean; clientMessageId: string; sequence: number; status: string }>(
      "message:send", payload),
  read: (conversationId: string, readUpToSequence: number) =>
    emitAck("conversation:read", { conversationId, readUpToSequence, deliveredUpToSequence: readUpToSequence }).catch(() => undefined),
  delivered: (conversationId: string, deliveredUpToSequence: number) =>
    emitAck("conversation:delivered", { conversationId, deliveredUpToSequence }).catch(() => undefined),
  typingStart: (conversationId: string) =>
    emitAck("typing:start", { conversationId }).catch(() => undefined),
  typingStop: (conversationId: string) =>
    emitAck("typing:stop", { conversationId }).catch(() => undefined),
  presenceSubscribe: (userIds: string[]) =>
    emitAck<{ presence: ({ userId: string; online: boolean; lastSeenAt: string | null })[] }>(
      "presence:subscribe", { userIds: userIds.slice(0, 50) }),
  sync: (conversationId: string, afterSequence: number) =>
    emitAck<{ items: unknown[]; latestSequence: number }>(
      "conversation:sync", { conversationId, afterSequence, limit: 200 }),
};
