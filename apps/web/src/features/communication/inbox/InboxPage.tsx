"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { ChatPane } from "./chat/ChatPane";
import { ConnectionStatusBanner, InboxHeader, InboxLayout } from "./components/InboxChrome";
import { ConversationList } from "./conversations/ConversationList";
import { ConversationDetailsPanel } from "./details/ConversationDetailsPanel";
import {
  AddParticipantDialog, BlockUserDialog, CreateGroupDialog, DeleteMessageDialog,
  NewMessageDialog, RemoveParticipantDialog, ReportMessageDialog,
} from "./dialogs/InboxDialogs";
import {
  AttachmentPreviewDrawer, ConversationDetailsDrawer, InboxSettingsDrawer,
  ParticipantProfileDrawer, ShareRecordDrawer,
} from "./drawers/InboxDrawers";
import { useConversations, useMe } from "./hooks/useMessaging";
import { socketConnected, socketEvents } from "./realtime/messagingSocket";
import { MessageSearchPanel } from "./search/MessageSearchPanel";
import { useInboxStore } from "./store/inbox-ui.store";

// P26 Inbox — real B07 messaging. Layout/tokens preserved from the
// prototype; every list/message/presence value now comes from the API +
// Socket.IO. No sample people, no simulated replies, no fabricated state.
function InboxPageInner() {
  const me = useMe();
  const s = useInboxStore();
  const searchParams = useSearchParams();
  const deepLinkApplied = useRef(false);
  const enabled = me.isSuccess && !me.data.user.isAnonymous;
  const conversations = useConversations("all", "All Categories", "", enabled);

  // Deep links: /inbox?conversation=<id>&message=<id> | ?filter=requests | ?compose=<handle>
  useEffect(() => {
    if (deepLinkApplied.current || !enabled) return;
    deepLinkApplied.current = true;
    const conversationId = searchParams.get("conversation");
    const messageId = searchParams.get("message");
    const filter = searchParams.get("filter");
    if (filter === "requests") s.set({ filter: "requests" });
    const compose = searchParams.get("compose");
    if (compose) s.set({ dialog: "new-message", composeHandle: compose });
    if (conversationId) {
      s.selectConversation(conversationId);
      if (messageId) s.set({ highlightMessageId: messageId });
    }
  }, [enabled, searchParams]);

  // Default-select the most recent conversation on desktop.
  useEffect(() => {
    if (!enabled || s.activeId || searchParams.get("conversation")) return;
    const first = conversations.data?.pages[0]?.items[0];
    if (first && window.innerWidth >= 1024) s.selectConversation(first.id, first.unreadCount);
  }, [enabled, conversations.data]);

  // Presence subscriptions for visible direct-conversation partners.
  useEffect(() => {
    if (!enabled || !socketConnected()) return;
    const meId = me.data?.user.id;
    const ids = new Set<string>();
    for (const page of conversations.data?.pages ?? []) {
      for (const c of page.items) {
        for (const p of c.participants) if (p.userId !== meId) ids.add(p.userId);
      }
    }
    if (ids.size === 0) return;
    void socketEvents.presenceSubscribe([...ids].slice(0, 50))
      .then((res) => res.presence.forEach((p) =>
        s.setPresence(p.userId, { online: p.online, lastSeenAt: p.lastSeenAt })))
      .catch(() => undefined);
  }, [enabled, conversations.data, s.connection]);

  useEffect(() => {
    if (!s.notice) return;
    const t = setTimeout(() => s.set({ notice: null }), 4200);
    return () => clearTimeout(t);
  }, [s.notice]);

  if (me.isLoading) {
    return <div className="mx-auto w-full max-w-[1500px] px-3 py-4 sm:px-5"><p className="text-sm text-muted">Loading your inbox…</p></div>;
  }
  if (me.isError || !enabled) {
    const unauthorized = me.error instanceof ApiError && me.error.status === 401;
    const anonymous = Boolean(me.data?.user.isAnonymous);
    return (
      <div className="mx-auto w-full max-w-[1500px] px-3 py-4 sm:px-5">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h1 className="font-display text-2xl font-bold text-ink">
            {anonymous ? "Create an account to use messaging" : unauthorized ? "Sign in to see your inbox" : "Inbox unavailable"}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            {anonymous
              ? "Guest sessions cannot send or receive private messages. Register a free account to message reviewers, project teammates and hiring teams."
              : unauthorized
                ? "Your conversations are private to your account. No sample conversations are shown."
                : `Could not reach the messaging service (${me.error instanceof ApiError ? me.error.code : "network error"}). Please retry.`}
          </p>
          <div className="mt-4 flex gap-2">
            <Link href="/home" className="rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white">
              {unauthorized || anonymous ? "Sign in or register" : "Go home"}
            </Link>
            {!unauthorized && !anonymous && (
              <button className="rounded-[10px] border border-border px-3.5 py-2 text-sm font-semibold text-ink" onClick={() => void me.refetch()}>
                Retry
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  const meId = me.data.user.id;
  return (
    <div className="mx-auto w-full max-w-[1500px] px-3 py-4 sm:px-5">
      <InboxHeader enabled={enabled} />
      <ConnectionStatusBanner />
      <InboxLayout
        list={<ConversationList meId={meId} enabled={enabled} />}
        chat={<ChatPane meId={meId} meName={me.data.user.name} enabled={enabled} />}
        details={<ConversationDetailsPanel meId={meId} />}
      />
      <NewMessageDialog />
      <CreateGroupDialog />
      <AddParticipantDialog />
      <RemoveParticipantDialog meId={meId} />
      <DeleteMessageDialog />
      <ReportMessageDialog meId={meId} />
      <BlockUserDialog />
      <ParticipantProfileDrawer meId={meId} />
      <ShareRecordDrawer />
      <AttachmentPreviewDrawer />
      <ConversationDetailsDrawer meId={meId} />
      <InboxSettingsDrawer enabled={enabled} />
      <MessageSearchPanel />
      {s.notice && (
        <div role="status" className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-canvas shadow-lg">
          {s.notice}
        </div>
      )}
    </div>
  );
}

export function InboxPage() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-[1500px] px-3 py-4 sm:px-5"><p className="text-sm text-muted">Loading your inbox…</p></div>}>
      <InboxPageInner />
    </Suspense>
  );
}
