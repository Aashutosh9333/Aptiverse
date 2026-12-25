"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive, ArrowDown, ArrowLeft, Ban, Briefcase, Check, CheckCheck, Clock,
  CornerUpLeft, Flag, LogOut, MessageSquareOff, MoreVertical, PanelRight,
  Pencil, Reply, RotateCcw, Search, Trash2, TriangleAlert, UserMinus, UserPlus,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  flattenMessages, flushOutbox, invalidateLists, messagingKeys, patchMessage,
  setConversationCache, useConversation, useMarkRead, useMessages,
} from "../hooks/useMessaging";
import { socketConnected, socketEvents } from "../realtime/messagingSocket";
import { messagingApi } from "../services/messaging.api";
import { useInboxStore, type OutboxEntry } from "../store/inbox-ui.store";
import {
  CATEGORY_BY_TYPE, CATEGORY_TONE, isGroupLike, otherParticipant,
  type Conversation, type Message,
} from "../types/messaging.types";
import { formatClock, formatDateSeparator, lastSeenLabel } from "../utils/format";
import { card, iconBtn } from "../components/inbox-ui";
import { ConversationAvatar } from "../conversations/ConversationAvatar";
import { MessageBody } from "../message-types/MessageBody";
import { MessageComposer } from "../composer/MessageComposer";

const QUICK_REACTIONS = ["👍", "❤️", "🎉"];

function deliveryState(message: Message, conversation: Conversation, meId: string): string {
  if (message.clientStatus === "failed") return "failed";
  if (message.clientStatus === "pending" || message.sequence === 0) return "pending";
  const others = conversation.participants.filter((p) => p.userId !== meId && p.status === "ACTIVE");
  if (others.length === 0) return "sent";
  if (others.every((p) => p.readUpToSequence >= message.sequence)) return "read";
  if (others.every((p) => p.deliveredUpToSequence >= message.sequence)) return "delivered";
  if (message.receipts && message.receipts.readCount >= message.receipts.othersCount && message.receipts.othersCount > 0) return "read";
  if (message.receipts && message.receipts.deliveredCount >= message.receipts.othersCount && message.receipts.othersCount > 0) return "delivered";
  return "sent";
}

function DeliveryStatus({ state }: { state: string }) {
  const label = state === "read" ? "Read" : state === "delivered" ? "Delivered" : state === "sent" ? "Sent" : state === "failed" ? "Failed to send" : "Sending";
  const icon = state === "read" ? <CheckCheck size={13} className="text-primary" />
    : state === "delivered" ? <CheckCheck size={13} />
    : state === "sent" ? <Check size={13} />
    : state === "failed" ? <TriangleAlert size={13} className="text-error" />
    : <Clock size={13} />;
  return <span className="inline-flex items-center gap-1" title={label} aria-label={label}>{icon}<span className="sr-only">{label}</span></span>;
}

function MessageItem({ message, conversation, meId, showSender }: {
  message: Message; conversation: Conversation; meId: string; showSender?: boolean;
}) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const highlight = s.highlightMessageId === message.id;
  const react = useMutation({
    mutationFn: (emoji: string) => messagingApi.toggleReaction(conversation.id, message.id, emoji),
    onSuccess: (result) => patchMessage(qc, conversation.id, message.id, {
      reactions: result.reactions.map((r) => ({ ...r, byMe: r.userIds.includes(meId) })),
    }),
    onError: (err) => s.notify(err instanceof Error ? err.message : "Reaction failed."),
  });
  if (message.type === "SYSTEM") {
    return <p className="py-1 text-center text-xs text-muted">{formatClock(message.createdAt)} · {message.systemText ?? message.body}</p>;
  }
  const own = message.senderId === meId;
  const withinWindow = Date.now() - new Date(message.createdAt).getTime() < 24 * 3600_000;
  const canEdit = own && !message.deleted && withinWindow && message.type === "TEXT";
  const canDeleteEveryone = own && !message.deleted && withinWindow;
  const cls = "inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-ink";
  if (message.senderBlockedByMe && !own && !message.deleted) {
    return (
      <div className="flex justify-start" id={`msg-${message.id}`}>
        <p className="rounded-2xl bg-surface-subtle px-3.5 py-2.5 text-xs italic text-muted">
          Message from a blocked user — hidden by your block.
        </p>
      </div>
    );
  }
  return (
    <div className={`group flex ${own ? "justify-end" : "justify-start"}`} id={`msg-${message.id}`}>
      <div className={`flex max-w-[85%] items-start gap-1.5 sm:max-w-[75%] ${own ? "flex-row-reverse" : ""}`}>
        <div className={highlight ? "rounded-2xl ring-2 ring-primary" : ""}>
          {showSender && !own && (
            <p className="mb-0.5 text-xs">
              <strong className="text-ink">{message.sender?.name ?? "Member"}</strong>{" "}
              <span className="text-muted">{formatClock(message.createdAt)}</span>
            </p>
          )}
          <div className={`rounded-2xl px-3.5 py-2.5 ${own ? "bg-pill text-ink" : "bg-surface-subtle text-ink"}`}>
            {message.replyTo && (
              <div className="mb-1 flex items-start gap-1.5 rounded-lg bg-surface-subtle px-2 py-1 text-xs text-muted">
                <CornerUpLeft size={12} className="mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <strong className="text-ink">{message.replyTo.senderName}:</strong>{" "}
                  <span className="line-clamp-1">{message.replyTo.deleted ? "Message deleted" : message.replyTo.preview}</span>
                </span>
              </div>
            )}
            <MessageBody message={message} />
          </div>
          <div className={`mt-0.5 flex items-center gap-1.5 text-[11px] text-muted ${own ? "justify-end" : ""}`}>
            <span>{formatClock(message.createdAt)}</span>
            {message.editedAt && <span>· edited</span>}
            {own && <DeliveryStatus state={deliveryState(message, conversation, meId)} />}
            {message.clientStatus === "failed" && (
              <button
                className="inline-flex items-center gap-1 font-semibold text-error-strong hover:underline"
                onClick={() => {
                  if (message.clientMessageId) {
                    s.updateOutbox(message.clientMessageId, { status: "pending", error: undefined });
                    void flushOutbox(qc);
                  }
                }}
              >
                <RotateCcw size={11} /> Retry
              </button>
            )}
          </div>
          {message.clientError && <p className="text-[11px] text-error-strong">{message.clientError}</p>}
          {message.reactions.length > 0 && (
            <div className="mt-1 flex gap-1">
              {message.reactions.map((r) => (
                <button
                  key={r.emoji} aria-label={`Reaction ${r.emoji} by ${r.count}`}
                  onClick={() => react.mutate(r.emoji)}
                  className={`rounded-full border px-2 py-0.5 text-xs ${r.byMe ? "border-primary bg-pill" : "border-border bg-surface"}`}
                >
                  {r.emoji} {r.count}
                </button>
              ))}
            </div>
          )}
        </div>
        {!message.deleted && message.sequence > 0 && (
          <span className="flex items-center rounded-xl border border-border bg-surface px-1 py-0.5 opacity-0 shadow-sm transition group-hover:opacity-100 group-focus-within:opacity-100">
            {QUICK_REACTIONS.map((e) => (
              <button key={e} className={cls} aria-label={`React ${e}`} onClick={() => react.mutate(e)}><span className="text-xs">{e}</span></button>
            ))}
            <button className={cls} aria-label="Reply" onClick={() => s.set({ replyTo: message, editing: null })}><Reply size={14} /></button>
            {canEdit && <button className={cls} aria-label="Edit message" onClick={() => s.set({ editing: message, replyTo: null })}><Pencil size={14} /></button>}
            {(canDeleteEveryone || own) && (
              <button className={cls} aria-label="Delete message" onClick={() => s.set({ dialog: "delete-message", targetMessageId: message.id })}><Trash2 size={14} /></button>
            )}
            {!own && (
              <button className={cls} aria-label="Report message" onClick={() => s.set({ dialog: "report-message", targetMessageId: message.id })}><Flag size={14} /></button>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

function optimisticMessage(entry: OutboxEntry, meId: string, meName: string): Message {
  return {
    id: `local-${entry.clientMessageId}`,
    conversationId: entry.conversationId,
    sequence: 0,
    clientMessageId: entry.clientMessageId,
    sender: { userId: meId, name: meName, handle: null, avatarUrl: null },
    senderId: meId,
    type: entry.type,
    body: entry.body ?? "",
    linkUrl: entry.linkUrl ?? null,
    replyTo: null,
    attachments: entry.attachments ?? [],
    reactions: [],
    editedAt: null, editCount: 0, deleted: false, deletionScope: null,
    systemEvent: null, systemMeta: null, systemText: null, senderBlockedByMe: false,
    receipts: null,
    createdAt: entry.createdAt,
    clientStatus: entry.status,
    clientError: entry.error,
  };
}

export function ChatPane({ meId, meName, enabled }: { meId: string; meName: string; enabled: boolean }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const activeId = s.activeId;
  const conversationQuery = useConversation(activeId, enabled);
  const messagesQuery = useMessages(activeId, enabled);
  const markRead = useMarkRead();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const [menu, setMenu] = useState(false);
  const conversation = conversationQuery.data;
  const serverMessages = useMemo(() => flattenMessages(messagesQuery.data), [messagesQuery.data]);
  const outbox = s.outbox.filter((e) => e.conversationId === activeId);
  const messages = useMemo(
    () => [...serverMessages, ...outbox.map((e) => optimisticMessage(e, meId, meName))],
    [serverMessages, outbox, meId, meName],
  );
  const latestSequence = messagesQuery.data?.pages[0]?.latestSequence ?? conversation?.lastSequence ?? 0;
  const typing = (activeId ? s.typing[activeId] ?? [] : []).filter((t) => t.userId !== meId);
  const other = conversation ? otherParticipant(conversation, meId) : undefined;
  const otherPresence = other ? s.presence[other.userId] : undefined;

  // Join the realtime room + subscribe to presence for participants.
  useEffect(() => {
    if (!activeId || !enabled) return;
    let cancelled = false;
    const join = () => {
      if (!socketConnected()) return;
      void socketEvents.join(activeId)
        .then((ack) => { if (!cancelled) s.setTyping(activeId, ack.typing.filter((t) => t.userId !== meId)); })
        .catch(() => undefined);
    };
    join();
    const interval = setInterval(join, 30_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
      void socketEvents.leave(activeId);
    };
  }, [activeId, enabled, meId, s.connection]);

  useEffect(() => {
    if (!conversation || !socketConnected()) return;
    const ids = conversation.participants.filter((p) => p.userId !== meId).map((p) => p.userId);
    if (ids.length === 0) return;
    void socketEvents.presenceSubscribe(ids)
      .then((res) => res.presence.forEach((p) => s.setPresence(p.userId, { online: p.online, lastSeenAt: p.lastSeenAt })))
      .catch(() => undefined);
  }, [conversation?.id, meId, s.connection]);

  // Mark read when viewing the latest messages.
  useEffect(() => {
    if (!activeId || !conversation || latestSequence === 0) return;
    if (conversation.me.readUpToSequence >= latestSequence) return;
    const t = setTimeout(() => markRead.mutate({ id: activeId, sequence: latestSequence }), 400);
    return () => clearTimeout(t);
  }, [activeId, latestSequence, conversation?.me.readUpToSequence]);

  // Scroll to bottom on open/new message (unless reading history).
  const lastMessageId = messages[messages.length - 1]?.id;
  useEffect(() => {
    const el = scrollRef.current;
    if (el && !awayFromBottom) el.scrollTop = el.scrollHeight;
  }, [activeId, lastMessageId]);
  useEffect(() => {
    if (s.highlightMessageId) {
      document.getElementById(`msg-${s.highlightMessageId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      const t = setTimeout(() => s.set({ highlightMessageId: null }), 3000);
      return () => clearTimeout(t);
    }
  }, [s.highlightMessageId, messages.length]);

  const archiveMutation = useMutation({
    mutationFn: () => messagingApi.setArchived(conversation!.id, !conversation!.me.archived),
    onSuccess: (r) => setConversationCache(qc, r.item),
  });
  const leaveMutation = useMutation({
    mutationFn: () => messagingApi.leave(conversation!.id),
    onSuccess: () => {
      s.selectConversation(null);
      qc.removeQueries({ queryKey: messagingKeys.messages(conversation!.id) });
      invalidateLists(qc);
      s.notify("You left the conversation. Others keep their history.");
    },
    onError: (err) => s.notify(err instanceof Error ? err.message : "Could not leave."),
  });

  if (!activeId) {
    return (
      <div className={`${card} flex h-full max-h-[78vh] flex-col items-center justify-center px-6 text-center lg:max-h-none`}>
        <MessageSquareOff className="text-muted" size={36} />
        <p className="mt-3 text-sm font-semibold text-ink">Select a conversation</p>
        <p className="mt-1 max-w-xs text-xs text-muted">Choose a conversation from the list, or start a new message.</p>
      </div>
    );
  }
  if (conversationQuery.isLoading) {
    return <div className={`${card} flex h-full max-h-[78vh] items-center justify-center text-sm text-muted lg:max-h-none`}>Loading conversation…</div>;
  }
  if (conversationQuery.isError || !conversation) {
    return (
      <div className={`${card} flex h-full max-h-[78vh] flex-col items-center justify-center px-6 text-center lg:max-h-none`}>
        <p className="text-sm font-semibold text-ink">Conversation unavailable</p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          {conversationQuery.error instanceof Error ? conversationQuery.error.message : "It may have been removed, or you are no longer a participant."}
        </p>
        <button className="mt-3 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white" onClick={() => s.selectConversation(null)}>
          Back to conversations
        </button>
      </div>
    );
  }

  const category = CATEGORY_BY_TYPE[conversation.type];
  const presenceLabel = conversation.type === "DIRECT" && otherPresence
    ? otherPresence.online ? "Online" : lastSeenLabel(otherPresence.lastSeenAt)
    : conversation.subtitle;
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle";
  const groups: { day: string; messages: Message[] }[] = [];
  for (const m of messages) {
    const day = m.createdAt.slice(0, 10);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.messages.push(m);
    else groups.push({ day, messages: [m] });
  }
  const unreadSeparatorSequence = s.unreadAtOpen > 0 && conversation.lastSequence > 0
    ? conversation.lastSequence - s.unreadAtOpen + 1 : -1;

  return (
    <div className={`${card} flex h-full max-h-[78vh] flex-col lg:max-h-none`}>
      <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
        <button className={`${iconBtn} lg:hidden`} aria-label="Back to conversations" onClick={() => s.set({ mobilePane: "list" })}><ArrowLeft size={17} /></button>
        <button
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          onClick={() => other && s.set({ drawer: "participant", targetParticipantId: other.userId })}
        >
          <ConversationAvatar name={conversation.title} avatarUrl={conversation.avatarUrl} isGroup={isGroupLike(conversation)} online={otherPresence?.online} />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-ink">{conversation.title}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_TONE[category]}`}>{category}</span>
              {conversation.isDemo && <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-semibold text-warning-strong">Demo (fictional)</span>}
            </span>
            <span className="block truncate text-xs text-muted">{presenceLabel}</span>
          </span>
        </button>
        {conversation.context?.href && (
          <Link href={conversation.context.href} className="hidden shrink-0 rounded-[10px] border border-border px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-subtle md:block">
            View related record
          </Link>
        )}
        <button className={iconBtn} aria-label="Search in conversation" onClick={() => s.set({ searchMode: "conversation" })}><Search size={16} /></button>
        <button
          className={iconBtn} aria-label="Toggle conversation details"
          onClick={() => s.set({ detailsOpen: !s.detailsOpen, drawer: window.innerWidth < 1280 ? "details" : s.drawer })}
        >
          <PanelRight size={16} />
        </button>
        <span className="relative">
          <button className={iconBtn} aria-label="Conversation options" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><MoreVertical size={16} /></button>
          {menu && (
            <span className="absolute right-0 top-10 z-20 block w-56 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg">
              {isGroupLike(conversation) && (conversation.me.role === "OWNER" || conversation.me.role === "ADMIN") && (
                <button className={item} onClick={() => { setMenu(false); s.set({ dialog: "add-participant" }); }}><UserPlus size={15} /> Add participant</button>
              )}
              {isGroupLike(conversation) && (conversation.me.role === "OWNER" || conversation.me.role === "ADMIN") && (
                <button className={item} onClick={() => { setMenu(false); s.set({ dialog: "remove-participant" }); }}><UserMinus size={15} /> Remove participant</button>
              )}
              <button className={item} onClick={() => { setMenu(false); archiveMutation.mutate(); }}>
                <Archive size={15} /> {conversation.me.archived ? "Unarchive conversation" : "Archive conversation"}
              </button>
              {conversation.type !== "DIRECT" && (
                <button className={item} onClick={() => { setMenu(false); leaveMutation.mutate(); }}>
                  <LogOut size={15} /> Leave conversation
                </button>
              )}
              {conversation.type === "DIRECT" && other && !conversation.blockedByMe && (
                <button className={`${item} text-error-strong`} onClick={() => { setMenu(false); s.set({ dialog: "block-user", targetParticipantId: other.userId }); }}>
                  <Ban size={15} /> Block {other.name}
                </button>
              )}
            </span>
          )}
        </span>
      </div>

      {conversation.context && (
        <div className="flex items-start gap-3 border-b border-border bg-pill/40 px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-surface text-primary-strong"><Briefcase size={17} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{conversation.context.title}</p>
            <p className="truncate text-xs text-muted">{conversation.context.subtitle}</p>
            {conversation.context.status && (
              <span className="mt-1 inline-block rounded-full bg-pill px-2 py-0.5 text-[11px] font-semibold text-primary-strong">{conversation.context.status}</span>
            )}
          </div>
          {conversation.context.href && (
            <Link href={conversation.context.href} className="shrink-0 text-xs font-semibold text-primary-strong hover:underline">Open →</Link>
          )}
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef} className="h-full overflow-y-auto px-4 py-3"
          onScroll={(e) => { const el = e.currentTarget; setAwayFromBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 240); }}
        >
          {messagesQuery.hasNextPage && (
            <div className="flex justify-center py-2">
              <button
                onClick={() => void messagesQuery.fetchNextPage()}
                disabled={messagesQuery.isFetchingNextPage}
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-primary-strong hover:bg-surface-subtle disabled:opacity-50"
              >
                {messagesQuery.isFetchingNextPage ? "Loading…" : "Load older messages"}
              </button>
            </div>
          )}
          {messagesQuery.isLoading ? (
            <p className="py-10 text-center text-sm text-muted">Loading messages…</p>
          ) : messagesQuery.isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-ink">Could not load messages</p>
              <button className="mt-3 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white" onClick={() => void messagesQuery.refetch()}>Retry</button>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <MessageSquareOff className="text-muted" size={32} />
              <p className="mt-2 text-sm font-semibold text-ink">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs text-muted">This is the start of your conversation with {conversation.title}. Say hello below.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {groups.map((g) => (
                <div key={g.day} className="space-y-2.5">
                  <div className="flex justify-center py-2">
                    <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-muted">{formatDateSeparator(g.messages[0].createdAt)}</span>
                  </div>
                  {g.messages.map((m) => (
                    <div key={m.id}>
                      {m.sequence === unreadSeparatorSequence && (
                        <div className="flex items-center gap-3 py-2" role="separator" aria-label={`${s.unreadAtOpen} unread messages`}>
                          <span className="h-px flex-1 bg-primary" />
                          <span className="text-xs font-semibold text-primary-strong">{s.unreadAtOpen} unread</span>
                          <span className="h-px flex-1 bg-primary" />
                        </div>
                      )}
                      <MessageItem message={m} conversation={conversation} meId={meId} showSender={isGroupLike(conversation)} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
          {typing.length > 0 && (
            <p className="flex items-center gap-2 px-1 py-1 text-xs text-muted" aria-live="polite">
              <span className="flex gap-1" aria-hidden>
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:240ms]" />
              </span>
              {typing.map((t) => t.name).join(", ")} {typing.length === 1 ? "is" : "are"} typing…
            </p>
          )}
        </div>
        {awayFromBottom && (
          <button
            onClick={() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })}
            className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-primary-filled px-3 py-1.5 text-xs font-semibold text-white shadow"
          >
            <ArrowDown size={13} /> Latest
          </button>
        )}
      </div>

      <MessageComposer conversation={conversation} meId={meId} />
    </div>
  );
}
