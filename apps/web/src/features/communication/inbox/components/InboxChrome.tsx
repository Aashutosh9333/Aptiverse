"use client";
import type { ReactNode } from "react";
import { CheckCheck, PenSquare, Settings2, WifiOff } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { flushOutbox, invalidateLists, useConversations, useUnreadCount } from "../hooks/useMessaging";
import { messagingApi } from "../services/messaging.api";
import { useInboxStore } from "../store/inbox-ui.store";
import { btn, btnPrimary } from "./inbox-ui";

export function InboxUnreadCount({ enabled }: { enabled: boolean }) {
  const unread = useUnreadCount(enabled);
  const total = unread.data ?? 0;
  if (total === 0)
    return <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success-strong">All caught up</span>;
  return <span className="rounded-full bg-pill px-2.5 py-0.5 text-xs font-semibold text-primary-strong">{total} unread</span>;
}

export function InboxHeader({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const conversations = useConversations("all", "All Categories", "", enabled);
  const markAllRead = async () => {
    const items = conversations.data?.pages.flatMap((p) => p.items) ?? [];
    const unreadItems = items.filter((c) => c.unreadCount > 0);
    await Promise.allSettled(unreadItems.map((c) => messagingApi.markRead(c.id, c.lastSequence)));
    invalidateLists(qc);
    s.notify(unreadItems.length ? "All conversations marked as read." : "Nothing unread.");
  };
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-ink">Inbox</h1>
          <InboxUnreadCount enabled={enabled} />
        </div>
        <p className="mt-1 max-w-xl text-sm text-muted">
          Manage your conversations, collaborate with developers and stay connected across Aptiverse.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => void markAllRead()}>
          <CheckCheck size={16} /> Mark All as Read
        </button>
        <button className={btn} onClick={() => s.set({ drawer: "settings" })}>
          <Settings2 size={16} /> Inbox Settings
        </button>
        <button className={btnPrimary} onClick={() => s.set({ dialog: "new-message" })}>
          <PenSquare size={16} /> New Message
        </button>
      </div>
    </div>
  );
}

export function ConnectionStatusBanner() {
  const qc = useQueryClient();
  const connection = useInboxStore((st) => st.connection);
  const queued = useInboxStore((st) => st.outbox.filter((e) => e.status === "pending").length);
  if (connection === "online") return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-warning bg-warning-soft px-4 py-3 text-sm text-warning-strong" role="alert">
      <WifiOff size={18} />
      <span className="font-semibold">{connection === "reconnecting" ? "Reconnecting…" : "You are offline."}</span>
      <span>
        {queued > 0
          ? `${queued} message(s) queued — they will send automatically after reconnect sync.`
          : "Messages will queue and send automatically after reconnect sync."}
      </span>
      <button
        className="ml-auto rounded-[10px] bg-warning px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        disabled={connection === "reconnecting"}
        onClick={() => void flushOutbox(qc)}
      >
        Retry now
      </button>
    </div>
  );
}

/** Three-pane desktop layout; mobile switches between list and chat panes. */
export function InboxLayout({ list, chat, details }: { list: ReactNode; chat: ReactNode; details: ReactNode }) {
  const { detailsOpen, mobilePane } = useInboxStore();
  return (
    <div className={`grid gap-4 lg:h-[calc(100vh-220px)] lg:min-h-[560px] ${detailsOpen ? "xl:grid-cols-[340px_minmax(0,1fr)_320px]" : "xl:grid-cols-[340px_minmax(0,1fr)]"} lg:grid-cols-[320px_minmax(0,1fr)]`}>
      <section aria-label="Conversations" className={`min-h-0 ${mobilePane === "chat" ? "hidden lg:block" : ""}`}>{list}</section>
      <section aria-label="Conversation" className={`min-h-0 ${mobilePane === "list" ? "hidden lg:block" : ""}`}>{chat}</section>
      {detailsOpen && <aside aria-label="Conversation details" className="hidden min-h-0 xl:block">{details}</aside>}
    </div>
  );
}
