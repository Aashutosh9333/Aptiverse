// B07 typed realtime event contract (protocol v1) + broadcast seam.
// The service layer persists to PostgreSQL first, then calls the
// registered broadcaster; realtime.ts registers the Socket.IO
// implementation at server start. When no broadcaster is registered
// (unit tests, scripts) broadcasts are no-ops and clients reconcile
// from PostgreSQL on reconnect — a missed broadcast is never data loss.

export const PROTOCOL_VERSION = 1;

/** Client → server events (all require an ack callback). */
export const CLIENT_EVENTS = {
  join: "conversation:join",
  leave: "conversation:leave",
  send: "message:send",
  edit: "message:edit",
  remove: "message:delete",
  react: "reaction:toggle",
  read: "conversation:read",
  delivered: "conversation:delivered",
  typingStart: "typing:start",
  typingStop: "typing:stop",
  presenceSubscribe: "presence:subscribe",
  sync: "conversation:sync",
} as const;

/** Server → client events. Rooms are per-conversation and per-user only;
 *  private payloads are never broadcast globally. */
export const SERVER_EVENTS = {
  messageCreated: "message:created",
  messageUpdated: "message:updated",
  messageDeleted: "message:deleted",
  reactionUpdated: "reaction:updated",
  receiptUpdated: "receipt:updated",
  typingUpdated: "typing:updated",
  presenceUpdated: "presence:updated",
  conversationUpdated: "conversation:updated",
  conversationRemoved: "conversation:removed",
  invitationCreated: "invitation:created",
  notificationCreated: "notification:created",
  unreadUpdated: "unread:updated",
} as const;

export interface AckOk<T = Record<string, unknown>> {
  ok: true;
  v: number;
  data: T;
}
export interface AckErr {
  ok: false;
  v: number;
  error: string;
  message: string;
  retryAfterSeconds?: number;
}
export type Ack<T = Record<string, unknown>> = AckOk<T> | AckErr;

export interface Broadcaster {
  toConversation(conversationId: string, event: string, payload: unknown): void;
  toUser(userId: string, event: string, payload: unknown): void;
  /** Force-leave a user's sockets from a conversation room (revocation). */
  evictFromConversation(userId: string, conversationId: string): void;
  /** Disconnect every socket for a user (logout/ban/session revoke). */
  disconnectUser(userId: string): void;
}

let broadcaster: Broadcaster | null = null;

export function setBroadcaster(next: Broadcaster | null): void {
  broadcaster = next;
}

export function broadcastToConversation(
  conversationId: string,
  event: string,
  payload: unknown,
): void {
  try {
    broadcaster?.toConversation(conversationId, event, payload);
  } catch {
    // Broadcast failure never fails the persisted operation; clients
    // reconcile via sequence sync on reconnect.
  }
}

export function broadcastToUser(
  userId: string,
  event: string,
  payload: unknown,
): void {
  try {
    broadcaster?.toUser(userId, event, payload);
  } catch {
    /* see above */
  }
}

export function evictFromConversation(
  userId: string,
  conversationId: string,
): void {
  try {
    broadcaster?.evictFromConversation(userId, conversationId);
  } catch {
    /* see above */
  }
}

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}
export function userRoom(userId: string): string {
  return `user:${userId}`;
}

/** Disconnect every socket for a user (session revoke/deactivate/delete). */
export function disconnectUserSockets(userId: string): void {
  try {
    broadcaster?.disconnectUser(userId);
  } catch {
    /* REST revocation already applied; sockets reconcile on reconnect. */
  }
}
