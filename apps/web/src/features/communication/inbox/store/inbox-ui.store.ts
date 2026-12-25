"use client";
import { create } from "zustand";
import type { InboxFilter, Message, MessageAttachment, PresenceView } from "../types/messaging.types";
// Zustand = UI state only (selection/panes/dialogs/drafts/outbox/presence/
// typing/connection). Server truth lives in TanStack Query.
export type DialogKind = "new-message" | "create-group" | "add-participant" | "remove-participant" | "block-user" | "delete-message" | "report-message" | null;
export type DrawerKind = "details" | "participant" | "attachment" | "settings" | "share-project" | null;
export interface OutboxEntry {
  clientMessageId: string; conversationId: string; type: "TEXT" | "IMAGE" | "FILE" | "LINK";
  body?: string; linkUrl?: string; replyToId?: string; attachmentIds?: string[];
  attachments?: MessageAttachment[]; attempts: number; status: "pending" | "failed";
  error?: string; createdAt: string;
}
interface InboxUiState {
  activeId: string | null; mobilePane: "list" | "chat"; detailsOpen: boolean;
  filter: InboxFilter; category: string; query: string; dialog: DialogKind; drawer: DrawerKind;
  searchMode: "conversation" | "global" | null; targetParticipantId: string | null;
  targetMessageId: string | null; previewAttachment: MessageAttachment | null;
  previewSenderName: string | null; replyTo: Message | null; editing: Message | null;
  notice: string | null; connection: "online" | "offline" | "reconnecting"; enterToSend: boolean;
  drafts: Record<string, string>; outbox: OutboxEntry[];
  presence: Record<string, PresenceView>; typing: Record<string, { userId: string; name: string }[]>;
  unreadAtOpen: number; highlightMessageId: string | null; composeHandle: string | null;
  set: (patch: Partial<InboxUiState>) => void;
  selectConversation: (id: string | null, unread?: number) => void;
  notify: (message: string) => void;
  setDraft: (conversationId: string, text: string) => void;
  clearDraft: (conversationId: string) => void;
  enqueue: (entry: OutboxEntry) => void;
  updateOutbox: (clientMessageId: string, patch: Partial<OutboxEntry>) => void;
  removeOutbox: (clientMessageId: string) => void;
  setPresence: (userId: string, view: PresenceView) => void;
  setTyping: (conversationId: string, typing: { userId: string; name: string }[]) => void;
  resetPrivateState: () => void;
}
const initial = {
  activeId: null as string | null, mobilePane: "list" as const, detailsOpen: true,
  filter: "all" as InboxFilter, category: "All Categories", query: "",
  dialog: null as DialogKind, drawer: null as DrawerKind,
  searchMode: null as "conversation" | "global" | null,
  targetParticipantId: null as string | null, targetMessageId: null as string | null,
  previewAttachment: null as MessageAttachment | null, previewSenderName: null as string | null,
  replyTo: null as Message | null, editing: null as Message | null, notice: null as string | null,
  connection: "offline" as const, enterToSend: true,
  drafts: {} as Record<string, string>, outbox: [] as OutboxEntry[],
  presence: {} as Record<string, PresenceView>,
  typing: {} as Record<string, { userId: string; name: string }[]>,
  unreadAtOpen: 0, highlightMessageId: null as string | null, composeHandle: null as string | null,
};
export const useInboxStore = create<InboxUiState>((set) => ({
  ...initial,
  set: (patch) => set(patch),
  selectConversation: (id, unread = 0) => set({ activeId: id, mobilePane: id ? "chat" : "list", replyTo: null, editing: null, unreadAtOpen: unread }),
  notify: (message) => set({ notice: message }),
  setDraft: (conversationId, text) => set((s) => ({ drafts: { ...s.drafts, [conversationId]: text } })),
  clearDraft: (conversationId) => set((s) => { const drafts = { ...s.drafts }; delete drafts[conversationId]; return { drafts }; }),
  enqueue: (entry) => set((s) => ({ outbox: [...s.outbox.filter((e) => e.clientMessageId !== entry.clientMessageId), entry] })),
  updateOutbox: (clientMessageId, patch) => set((s) => ({ outbox: s.outbox.map((e) => e.clientMessageId === clientMessageId ? { ...e, ...patch } : e) })),
  removeOutbox: (clientMessageId) => set((s) => ({ outbox: s.outbox.filter((e) => e.clientMessageId !== clientMessageId) })),
  setPresence: (userId, view) => set((s) => ({ presence: { ...s.presence, [userId]: view } })),
  setTyping: (conversationId, typing) => set((s) => ({ typing: { ...s.typing, [conversationId]: typing } })),
  resetPrivateState: () => set({ ...initial, enterToSend: useInboxStore.getState().enterToSend, connection: "offline" }),
}));
export function newClientMessageId(): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `cm-${rand}`;
}
