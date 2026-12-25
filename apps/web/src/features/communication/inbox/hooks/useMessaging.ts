"use client";
import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient,
  type InfiniteData, type QueryClient,
} from "@tanstack/react-query";
import { ApiError, authApi } from "@/lib/api";
import { messagingApi } from "../services/messaging.api";
import { socketConnected, socketEvents } from "../realtime/messagingSocket";
import { useInboxStore, type OutboxEntry } from "../store/inbox-ui.store";
import type {
  Conversation, ConversationType, InboxFilter, Message,
} from "../types/messaging.types";

// TanStack Query = server truth. Socket events patch these caches; REST
// refetch reconciles anything missed (persist-then-broadcast delivery).

export const messagingKeys = {
  all: ["messaging"] as const,
  conversations: (filter: string, type: string, q: string) =>
    ["messaging", "conversations", filter, type, q] as const,
  conversation: (id: string) => ["messaging", "conversation", id] as const,
  messages: (id: string) => ["messaging", "messages", id] as const,
  invitations: ["messaging", "invitations"] as const,
  unread: ["messaging", "unread"] as const,
  preferences: ["messaging", "preferences"] as const,
  blocks: ["messaging", "blocks"] as const,
};

export interface MeUser { id: string; name: string; email: string; role?: string; isAnonymous?: boolean | null }

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me() as Promise<{ user: MeUser }>,
    retry: false,
    staleTime: 60_000,
  });
}

const CATEGORY_TYPE: Record<string, ConversationType | undefined> = {
  "All Categories": undefined,
  "Career & Hiring": "RECRUITMENT",
  "Engineering Review": "REVIEW",
  "Direct Message": "DIRECT",
  Projects: "PROJECT",
  Group: "GROUP",
  Support: undefined,
};

export function useConversations(filter: InboxFilter, category: string, q: string, enabled: boolean) {
  const type = CATEGORY_TYPE[category];
  return useInfiniteQuery({
    queryKey: messagingKeys.conversations(filter, type ?? "", q),
    enabled: enabled && filter !== "requests",
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      messagingApi.listConversations({ filter, type, q: q || undefined, cursor: pageParam, limit: 30 }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 15_000,
  });
}

export function useConversation(id: string | null, enabled: boolean) {
  return useQuery({
    queryKey: messagingKeys.conversation(id ?? "none"),
    enabled: enabled && Boolean(id),
    queryFn: () => messagingApi.getConversation(id!).then((r) => r.item),
    staleTime: 10_000,
  });
}

export type MessagesPage = Awaited<ReturnType<typeof messagingApi.listMessages>>;

export function useMessages(id: string | null, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: messagingKeys.messages(id ?? "none"),
    enabled: enabled && Boolean(id),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => messagingApi.listMessages(id!, { cursor: pageParam, limit: 50 }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 10_000,
  });
}

/** Flatten infinite pages (latest first) into ascending, deduped messages. */
export function flattenMessages(data: InfiniteData<MessagesPage> | undefined): Message[] {
  if (!data) return [];
  const byId = new Map<string, Message>();
  for (const page of data.pages) for (const m of page.items) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.sequence - b.sequence);
}

export function useInvitations(enabled: boolean) {
  return useQuery({
    queryKey: messagingKeys.invitations, enabled,
    queryFn: () => messagingApi.listInvitations().then((r) => r.items),
    staleTime: 15_000,
  });
}

export function useUnreadCount(enabled: boolean) {
  return useQuery({
    queryKey: messagingKeys.unread, enabled,
    queryFn: () => messagingApi.unreadCount().then((r) => r.unreadCount),
    staleTime: 15_000,
  });
}

export function usePreferences(enabled: boolean) {
  return useQuery({
    queryKey: messagingKeys.preferences, enabled,
    queryFn: () => messagingApi.getPreferences().then((r) => r.item),
    staleTime: 30_000,
  });
}

export function useBlocks(enabled: boolean) {
  return useQuery({
    queryKey: messagingKeys.blocks, enabled,
    queryFn: () => messagingApi.listBlocks().then((r) => r.items),
    staleTime: 30_000,
  });
}

// ---------- cache patching (socket + mutations) ----------

export function upsertMessage(qc: QueryClient, message: Message): void {
  qc.setQueryData<InfiniteData<MessagesPage>>(
    messagingKeys.messages(message.conversationId),
    (data) => {
      if (!data || data.pages.length === 0) return data;
      const exists = data.pages.some((p) => p.items.some((m) => m.id === message.id));
      const pages = data.pages.map((page, index) => {
        if (exists) {
          return { ...page, items: page.items.map((m) => (m.id === message.id ? { ...m, ...message } : m)) };
        }
        if (index === 0) {
          const items = [...page.items, message].sort((a, b) => a.sequence - b.sequence);
          return { ...page, items, latestSequence: Math.max(page.latestSequence, message.sequence) };
        }
        return page;
      });
      return { ...data, pages };
    },
  );
}

export function patchMessage(qc: QueryClient, conversationId: string, messageId: string, patch: Partial<Message>): void {
  qc.setQueryData<InfiniteData<MessagesPage>>(messagingKeys.messages(conversationId), (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
      })),
    };
  });
}

export function invalidateLists(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: ["messaging", "conversations"] });
  void qc.invalidateQueries({ queryKey: messagingKeys.unread });
}

export function setConversationCache(qc: QueryClient, conversation: Conversation): void {
  qc.setQueryData(messagingKeys.conversation(conversation.id), conversation);
  invalidateLists(qc);
}

// ---------- outbox flush (offline/reconnect, idempotent) ----------

let flushing = false;

/**
 * Send queued messages in order. Socket first when connected, REST
 * otherwise — same service + clientMessageId dedupe either way, so a
 * retry after a lost ack never duplicates. Network/429 failures stay
 * pending for the next reconnect; hard 4xx rejections become "failed"
 * with a visible retry affordance. Nothing is silently dropped.
 */
export async function flushOutbox(qc: QueryClient): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    for (;;) {
      const entry = useInboxStore.getState().outbox.find((e) => e.status === "pending");
      if (!entry) break;
      const ok = await sendEntry(qc, entry);
      if (!ok) break; // offline/rate-limited: wait for reconnect
    }
  } finally {
    flushing = false;
  }
}

async function sendEntry(qc: QueryClient, entry: OutboxEntry): Promise<boolean> {
  const store = useInboxStore.getState();
  store.updateOutbox(entry.clientMessageId, { attempts: entry.attempts + 1 });
  const payload = {
    clientMessageId: entry.clientMessageId,
    type: entry.type,
    body: entry.body,
    linkUrl: entry.linkUrl,
    replyToId: entry.replyToId,
    attachmentIds: entry.attachmentIds,
  };
  try {
    let message: Message;
    if (socketConnected()) {
      const ack = await socketEvents.send({ conversationId: entry.conversationId, ...payload });
      message = ack.message as Message;
    } else {
      message = (await messagingApi.sendMessage(entry.conversationId, payload)).item;
    }
    store.removeOutbox(entry.clientMessageId);
    upsertMessage(qc, message);
    invalidateLists(qc);
    void qc.invalidateQueries({ queryKey: messagingKeys.conversation(entry.conversationId) });
    return true;
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    if (!apiErr || apiErr.status === 0 || apiErr.status === 429 || apiErr.status >= 500) {
      store.updateOutbox(entry.clientMessageId, {
        status: "pending",
        error: apiErr?.message ?? "Waiting for connection…",
      });
      return false;
    }
    store.updateOutbox(entry.clientMessageId, {
      status: "failed",
      error: apiErr.message,
    });
    return true; // continue with next entry; failed one stays visible
  }
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, sequence }: { id: string; sequence: number }) =>
      socketConnected()
        ? socketEvents.read(id, sequence).then(() => undefined)
        : messagingApi.markRead(id, sequence).then(() => undefined),
    onSuccess: (_data, vars) => {
      qc.setQueryData<Conversation>(messagingKeys.conversation(vars.id), (c) =>
        c ? { ...c, unreadCount: 0, me: { ...c.me, readUpToSequence: Math.max(c.me.readUpToSequence, vars.sequence), deliveredUpToSequence: Math.max(c.me.deliveredUpToSequence, vars.sequence) } } : c);
      invalidateLists(qc);
    },
  });
}
