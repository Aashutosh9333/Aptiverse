"use client";
import { useEffect, useState } from "react";
import {
  Archive, ArchiveRestore, Bell, BellOff, Check, Globe, Inbox as InboxIcon,
  PenSquare, Pin, PinOff, Search, SlidersHorizontal, Users, X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  invalidateLists, messagingKeys, setConversationCache,
  useConversations, useInvitations, useUnreadCount,
} from "../hooks/useMessaging";
import { messagingApi } from "../services/messaging.api";
import { useInboxStore } from "../store/inbox-ui.store";
import {
  CATEGORY_BY_TYPE, CATEGORY_TONE, isGroupLike, otherParticipant,
  type Conversation, type InboxFilter,
} from "../types/messaging.types";
import { formatMessageTimestamp } from "../utils/format";
import { card, iconBtn } from "../components/inbox-ui";
import { ConversationAvatar } from "./ConversationAvatar";

const CATEGORIES = ["All Categories", "Career & Hiring", "Engineering Review", "Direct Message", "Projects", "Group"];

function useDebounced(value: string, ms = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

function ConversationActions({ conversation }: { conversation: Conversation }) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: (action: "pin" | "mute" | "archive") =>
      action === "pin" ? messagingApi.setPinned(conversation.id, !conversation.me.pinned)
      : action === "mute" ? messagingApi.setMuted(conversation.id, !conversation.me.muted)
      : messagingApi.setArchived(conversation.id, !conversation.me.archived),
    onSuccess: (r) => setConversationCache(qc, r.item),
  });
  const cls = "inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-ink";
  return (
    <span className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()}>
      <button className={cls} aria-label={conversation.me.pinned ? "Unpin conversation" : "Pin conversation"} onClick={() => mutation.mutate("pin")}>
        {conversation.me.pinned ? <PinOff size={14} /> : <Pin size={14} />}
      </button>
      <button className={cls} aria-label={conversation.me.muted ? "Unmute conversation" : "Mute conversation"} onClick={() => mutation.mutate("mute")}>
        {conversation.me.muted ? <Bell size={14} /> : <BellOff size={14} />}
      </button>
      <button className={cls} aria-label={conversation.me.archived ? "Unarchive conversation" : "Archive conversation"} onClick={() => mutation.mutate("archive")}>
        {conversation.me.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
      </button>
    </span>
  );
}

function ConversationListItem({ conversation, meId }: { conversation: Conversation; meId: string }) {
  const activeId = useInboxStore((s) => s.activeId);
  const selectConversation = useInboxStore((s) => s.selectConversation);
  const presence = useInboxStore((s) => s.presence);
  const other = otherParticipant(conversation, meId);
  const active = conversation.id === activeId;
  const category = CATEGORY_BY_TYPE[conversation.type];
  const online = other ? presence[other.userId]?.online : undefined;
  return (
    <div
      role="button" tabIndex={0} aria-current={active}
      onClick={() => selectConversation(conversation.id, conversation.unreadCount)}
      onKeyDown={(e) => { if (e.key === "Enter") selectConversation(conversation.id, conversation.unreadCount); }}
      className={`group w-full cursor-pointer rounded-xl px-3 py-2.5 text-left ${active ? "bg-pill/60" : "hover:bg-surface-subtle"}`}
    >
      <div className="flex items-start gap-2.5">
        <ConversationAvatar name={conversation.title} avatarUrl={conversation.avatarUrl} isGroup={isGroupLike(conversation)} online={online} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-semibold text-ink">{conversation.title}</p>
            <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
              {conversation.me.pinned && <Pin size={11} aria-label="Pinned" />}
              {conversation.me.muted && <BellOff size={11} aria-label="Muted" />}
              {formatMessageTimestamp(conversation.lastMessageAt)}
              {conversation.unreadCount > 0 && (
                <span aria-label={`${conversation.unreadCount} unread`} className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-filled px-1 text-[11px] font-bold text-white">
                  {conversation.unreadCount}
                </span>
              )}
            </span>
          </div>
          <p className="truncate text-xs text-muted">{conversation.subtitle}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_TONE[category]}`}>{category}</span>
            {conversation.isDemo && <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-semibold text-warning-strong">Demo</span>}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-1">
            <p className={`truncate text-xs ${conversation.unreadCount ? "font-medium text-ink" : "text-muted"}`}>
              {conversation.preview || "No messages yet"}
            </p>
            <span className="hidden group-hover:block"><ConversationActions conversation={conversation} /></span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConversationRequests({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const invitations = useInvitations(enabled);
  const s = useInboxStore();
  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => messagingApi.respondInvitation(id, accept),
    onSuccess: (result, vars) => {
      void qc.invalidateQueries({ queryKey: messagingKeys.invitations });
      invalidateLists(qc);
      if (vars.accept && result.conversation) {
        setConversationCache(qc, result.conversation);
        s.selectConversation(result.conversation.id);
        s.set({ filter: "all" });
        s.notify("Request accepted — conversation started.");
      } else {
        s.notify("Request declined.");
      }
    },
    onError: (err) => s.notify(err instanceof Error ? err.message : "Could not respond to the request."),
  });
  if (invitations.isLoading) return <p className="px-3 py-8 text-center text-sm text-muted">Loading requests…</p>;
  if (invitations.isError) return <p className="px-3 py-8 text-center text-sm text-error-strong">Could not load requests. Retry from the list.</p>;
  const items = invitations.data ?? [];
  if (items.length === 0) return <p className="px-3 py-8 text-center text-sm text-muted">No pending conversation requests.</p>;
  return (
    <div className="space-y-2 p-2">
      {items.map((r) => (
        <article key={r.id} className="rounded-xl border border-border p-3">
          <div className="flex items-start gap-2.5">
            <ConversationAvatar name={r.from.name} avatarUrl={r.from.avatarUrl} isGroup={r.kind !== "DIRECT_REQUEST"} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-semibold text-ink">{r.from.name}</p>
                <span className="text-[11px] text-muted">{formatMessageTimestamp(r.createdAt)}</span>
              </div>
              <p className="text-xs text-muted">{r.from.headline || (r.kind === "DIRECT_REQUEST" ? "Message request" : "Group invitation")}</p>
              {r.conversationTitle && <p className="mt-1 text-xs font-medium text-primary-strong">{r.conversationTitle}</p>}
              {r.preview && <p className="mt-1 text-xs text-muted">{r.preview}</p>}
              <div className="mt-2 flex gap-2">
                <button
                  className="inline-flex items-center gap-1 rounded-[10px] bg-primary-filled px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: r.id, accept: true })}
                >
                  <Check size={13} /> Accept
                </button>
                <button
                  className="inline-flex items-center gap-1 rounded-[10px] border border-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-50"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: r.id, accept: false })}
                >
                  <X size={13} /> Decline
                </button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function ConversationList({ meId, enabled }: { meId: string; enabled: boolean }) {
  const s = useInboxStore();
  const debouncedQuery = useDebounced(s.query.trim());
  const conversationsQuery = useConversations(s.filter, s.category, debouncedQuery, enabled);
  const invitations = useInvitations(enabled);
  const unread = useUnreadCount(enabled);
  const conversations = conversationsQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const pinned = conversations.filter((c) => c.me.pinned);
  const recent = conversations.filter((c) => !c.me.pinned);
  const grouped = s.filter === "all" && !debouncedQuery;
  const tabs: { id: InboxFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: `Unread (${unread.data ?? 0})` },
    { id: "pinned", label: "Pinned" },
    { id: "archived", label: "Archived" },
    { id: "requests", label: `Requests (${invitations.data?.length ?? 0})` },
  ];
  return (
    <div className={`${card} flex h-full max-h-[70vh] flex-col lg:max-h-none`}>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-display text-base font-bold text-ink">Messages</h2>
        <span className="flex gap-1">
          <button className={iconBtn} aria-label="Inbox settings" onClick={() => s.set({ drawer: "settings" })}><SlidersHorizontal size={16} /></button>
          <button className={iconBtn} aria-label="Create group" onClick={() => s.set({ dialog: "create-group" })}><Users size={16} /></button>
          <button className={iconBtn} aria-label="New message" onClick={() => s.set({ dialog: "new-message" })}><PenSquare size={16} /></button>
        </span>
      </div>
      <div className="space-y-2.5 border-b border-border px-3 py-3">
        <div className="flex items-center gap-1">
          <label className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              aria-label="Search conversations"
              className="w-full rounded-[10px] border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary"
              placeholder="Search conversations…"
              value={s.query}
              onChange={(e) => s.set({ query: e.target.value })}
            />
          </label>
          <button
            aria-label="Search all messages" title="Search all messages"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink"
            onClick={() => s.set({ searchMode: "global" })}
          >
            <Globe size={17} />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id} onClick={() => s.set({ filter: t.id })} aria-pressed={s.filter === t.id}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${s.filter === t.id ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`}
            >
              {t.label}
            </button>
          ))}
          <select
            aria-label="Filter by category"
            className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink"
            value={s.category} onChange={(e) => s.set({ category: e.target.value })}
          >
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
        {s.filter === "requests" ? (
          <ConversationRequests enabled={enabled} />
        ) : conversationsQuery.isLoading ? (
          <p className="px-4 py-10 text-center text-sm text-muted">Loading conversations…</p>
        ) : conversationsQuery.isError ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-ink">Could not load conversations</p>
            <p className="mt-1 text-xs text-muted">{conversationsQuery.error instanceof Error ? conversationsQuery.error.message : "Network error."}</p>
            <button className="mt-3 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white" onClick={() => void conversationsQuery.refetch()}>
              Retry
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <InboxIcon className="mx-auto text-muted" size={32} />
            <p className="mt-2 text-sm font-semibold text-ink">No conversations found</p>
            <p className="mt-1 text-xs text-muted">
              Nothing matches this filter{debouncedQuery ? ` for “${debouncedQuery}”` : ""}{s.category !== "All Categories" ? ` in ${s.category}` : ""}.
            </p>
            <button
              className="mt-3 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white"
              onClick={() => s.set({ filter: "all", query: "", category: "All Categories" })}
            >
              Clear filters
            </button>
          </div>
        ) : grouped ? (
          <>
            {pinned.length > 0 && (
              <div>
                <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">Pinned</p>
                {pinned.map((c) => <ConversationListItem key={c.id} conversation={c} meId={meId} />)}
              </div>
            )}
            {recent.length > 0 && (
              <div>
                <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">Recent</p>
                {recent.map((c) => <ConversationListItem key={c.id} conversation={c} meId={meId} />)}
              </div>
            )}
          </>
        ) : (
          <div>
            <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
              {s.filter === "unread" ? "Unread" : s.filter === "pinned" ? "Pinned" : s.filter === "archived" ? "Archived" : "Results"}
            </p>
            {conversations.map((c) => <ConversationListItem key={c.id} conversation={c} meId={meId} />)}
          </div>
        )}
        {conversationsQuery.hasNextPage && s.filter !== "requests" && (
          <div className="flex justify-center py-3">
            <button
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-primary-strong hover:bg-surface-subtle disabled:opacity-50"
              disabled={conversationsQuery.isFetchingNextPage}
              onClick={() => void conversationsQuery.fetchNextPage()}
            >
              {conversationsQuery.isFetchingNextPage ? "Loading…" : "Load more conversations"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
