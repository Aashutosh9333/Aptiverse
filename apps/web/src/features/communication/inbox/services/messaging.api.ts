// B07 messaging REST client. Identity/roles/rooms are never sent by the
// client — the API derives them from the Better Auth session and checks
// participation on every call. No sample-data fallback on errors.
import { API_ROUTES } from "@aptiverse/api-contracts";
import { ApiError, api } from "@/lib/api";
import type {
  BlockItem, Conversation, ConversationType, Invitation, Message,
  MessageAttachment, MessagingPreferences, PresenceView, SearchHit, UserSearchItem,
} from "../types/messaging.types";

function qs(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
const post = <T,>(path: string, body: unknown = {}) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body) });
const patch = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body) });

export interface SendMessageInput {
  clientMessageId: string;
  type?: "TEXT" | "IMAGE" | "FILE" | "LINK";
  body?: string; linkUrl?: string; replyToId?: string; attachmentIds?: string[];
}

function rawUpload<T>(path: string, file: File, onProgress?: (pct: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", path);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    try { xhr.setRequestHeader("X-File-Name", file.name); }
    catch { xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name)); }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let data: unknown = {};
      try { data = JSON.parse(xhr.responseText || "{}"); } catch { /* non-JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) { resolve(data as T); return; }
      const body = data as { error?: string; message?: string };
      reject(new ApiError({ code: body.error ?? `HTTP_${xhr.status}`, status: xhr.status, message: body.message ?? "Upload failed." }));
    };
    xhr.onerror = () => reject(new ApiError({ code: "NETWORK_ERROR", status: 0, message: "Could not reach the server. Check your connection and retry." }));
    xhr.send(file);
  });
}

export const messagingApi = {
  listConversations: (input: { filter?: string; type?: ConversationType; q?: string; cursor?: string; limit?: number }) =>
    api<{ items: Conversation[]; nextCursor: string | null }>(
      `${API_ROUTES.messagingConversations}${qs({ filter: input.filter === "all" ? undefined : input.filter, type: input.type, q: input.q, cursor: input.cursor, limit: input.limit ?? 30 })}`),
  getConversation: (id: string) => api<{ item: Conversation }>(API_ROUTES.messagingConversation(id)),
  createDirect: (participantId: string, initialMessage?: { clientMessageId: string; body: string }) =>
    post<{ outcome: "conversation"; item: Conversation } | { outcome: "request"; invitationId: string; message: string }>(
      API_ROUTES.messagingConversations, { type: "DIRECT", participantId, initialMessage }),
  createGroup: (input: { title: string; description?: string; participantIds: string[] }) =>
    post<{ outcome: "conversation"; item: Conversation }>(API_ROUTES.messagingConversations, { type: "GROUP", ...input }),
  patchConversation: (id: string, input: { title?: string; description?: string }) =>
    patch<{ item: Conversation }>(API_ROUTES.messagingConversation(id), input),
  setArchived: (id: string, value: boolean) => post<{ item: Conversation }>(API_ROUTES.messagingConversationArchive(id), { value }),
  setMuted: (id: string, value: boolean) => post<{ item: Conversation }>(API_ROUTES.messagingConversationMute(id), { value }),
  setPinned: (id: string, value: boolean) => post<{ item: Conversation }>(API_ROUTES.messagingConversationPin(id), { value }),
  leave: (id: string) => post<{ ok: true }>(API_ROUTES.messagingConversationLeave(id)),
  markRead: (id: string, readUpToSequence: number) =>
    post<{ deliveredUpToSequence: number; readUpToSequence: number; changed: boolean }>(
      API_ROUTES.messagingConversationRead(id), { readUpToSequence, deliveredUpToSequence: readUpToSequence }),
  listMessages: (id: string, input: { cursor?: string; limit?: number; around?: string; after?: number } = {}) =>
    api<{ items: Message[]; nextCursor: string | null; hasMoreOlder: boolean; hasMoreNewer: boolean; latestSequence: number; readUpToSequence: number; deliveredUpToSequence: number }>(
      `${API_ROUTES.messagingMessages(id)}${qs({ cursor: input.cursor, limit: input.limit ?? 50, around: input.around, after: input.after })}`),
  sendMessage: (id: string, input: SendMessageInput) =>
    post<{ item: Message; deduplicated: boolean }>(API_ROUTES.messagingMessages(id), input),
  editMessage: (id: string, messageId: string, body: string) =>
    patch<{ item: Message }>(API_ROUTES.messagingMessage(id, messageId), { body }),
  deleteMessage: (id: string, messageId: string, scope: "me" | "everyone") =>
    api<{ ok: true; scope: string }>(`${API_ROUTES.messagingMessage(id, messageId)}?scope=${scope}`, { method: "DELETE" }),
  toggleReaction: (id: string, messageId: string, emoji: string) =>
    post<{ conversationId: string; messageId: string; reactions: { emoji: string; count: number; userIds: string[] }[]; reacted: boolean }>(
      API_ROUTES.messagingReactions(id, messageId), { emoji }),
  inviteParticipant: (id: string, userId: string) =>
    post<{ invitationId: string; status: string }>(API_ROUTES.messagingParticipants(id), { userId }),
  removeParticipant: (id: string, userId: string) =>
    api<{ ok: true }>(API_ROUTES.messagingParticipant(id, userId), { method: "DELETE" }),
  setParticipantRole: (id: string, userId: string, role: string) =>
    patch<{ item: Conversation }>(API_ROUTES.messagingParticipant(id, userId), { role }),
  listInvitations: () => api<{ items: Invitation[] }>(API_ROUTES.messagingInvitations),
  respondInvitation: (id: string, accept: boolean) =>
    post<{ outcome: string; conversation?: Conversation }>(accept ? API_ROUTES.messagingInvitationAccept(id) : API_ROUTES.messagingInvitationDecline(id)),
  search: (input: { q: string; conversationId?: string; type?: ConversationType; cursor?: string; limit?: number }) =>
    api<{ items: SearchHit[]; nextCursor: string | null }>(
      `${API_ROUTES.messagingSearch}${qs({ q: input.q, conversationId: input.conversationId, type: input.type, cursor: input.cursor, limit: input.limit ?? 30 })}`),
  unreadCount: () => api<{ unreadCount: number }>(API_ROUTES.messagingUnreadCount),
  searchUsers: (q: string) => api<{ items: UserSearchItem[] }>(`${API_ROUTES.messagingUsersSearch}${qs({ q })}`),
  presence: (userIds: string[]) =>
    api<{ items: ({ userId: string } & PresenceView)[] }>(`${API_ROUTES.messagingPresence}${qs({ userIds: userIds.join(",") })}`),
  listBlocks: () => api<{ items: BlockItem[] }>(API_ROUTES.messagingBlocks),
  block: (userId: string) => post<{ ok: true }>(API_ROUTES.messagingBlocks, { userId }),
  unblock: (userId: string) => api<{ ok: true }>(API_ROUTES.messagingBlock(userId), { method: "DELETE" }),
  report: (input: { reportedUserId: string; conversationId?: string; messageId?: string; category: string; details?: string }) =>
    post<{ item?: unknown; deduplicated?: boolean }>(API_ROUTES.messagingReports, input),
  getPreferences: () => api<{ item: MessagingPreferences }>(API_ROUTES.messagingPreferences),
  patchPreferences: (input: Partial<MessagingPreferences>) =>
    patch<{ item: MessagingPreferences }>(API_ROUTES.messagingPreferences, input),
  deleteDraftAttachment: (id: string) => api<{ ok: true }>(API_ROUTES.messagingAttachment(id), { method: "DELETE" }),
  openContextConversation: (kind: "application" | "review" | "project", id: string) => {
    const path = kind === "application" ? API_ROUTES.applicationConversation(id)
      : kind === "review" ? API_ROUTES.reviewConversation(id) : API_ROUTES.projectConversation(id);
    return post<{ item: Conversation }>(path);
  },
  uploadAttachment: (conversationId: string, file: File, onProgress?: (pct: number) => void) =>
    rawUpload<{ item: MessageAttachment }>(API_ROUTES.messagingAttachments(conversationId), file, onProgress).then((r) => r.item),
  uploadAvatar: (conversationId: string, file: File) =>
    rawUpload<{ item: Conversation }>(API_ROUTES.messagingConversationAvatar(conversationId), file).then((r) => r.item),
};
