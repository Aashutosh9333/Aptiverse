"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  flushOutbox, invalidateLists, messagingKeys, patchMessage, upsertMessage, useMe,
} from "../hooks/useMessaging";
import { useInboxStore } from "../store/inbox-ui.store";
import type { Conversation, Message } from "../types/messaging.types";
import { connectSocket, disconnectSocket, socketEvents } from "./messagingSocket";

// Shared realtime provider (mounted once in app Providers). Connects only
// for a registered account; guests/anonymous never open a socket. Socket
// events patch TanStack caches; on reconnect we rejoin the active room,
// sequence-sync missed messages and flush the outbox — PostgreSQL stays
// authoritative, a missed broadcast is reconciled, never lost.
export function MessagingProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const me = useMe();
  const userId = me.data?.user?.id;
  const anonymous = Boolean(me.data?.user?.isAnonymous);
  const meRef = useRef<string | undefined>(undefined);
  meRef.current = userId;

  useEffect(() => {
    if (!userId || anonymous) {
      disconnectSocket();
      useInboxStore.getState().set({ connection: "offline" });
      return;
    }
    const socket = connectSocket();
    const store = useInboxStore.getState;

    const onConnect = () => {
      store().set({ connection: "online" });
      invalidateLists(qc);
      void qc.invalidateQueries({ queryKey: messagingKeys.invitations });
      const activeId = store().activeId;
      if (activeId) {
        void socketEvents.join(activeId)
          .then((ack) => {
            store().setTyping(activeId, ack.typing.filter((t) => t.userId !== meRef.current));
            const cached = qc.getQueryData<{ pages: { latestSequence: number }[] }>(
              messagingKeys.messages(activeId));
            const known = cached?.pages[0]?.latestSequence ?? 0;
            if (ack.lastSequence > known) {
              return socketEvents.sync(activeId, known).then((res) => {
                for (const item of res.items) upsertMessage(qc, item as Message);
              });
            }
            return undefined;
          })
          .catch(() => {
            void qc.invalidateQueries({ queryKey: messagingKeys.messages(activeId) });
            void qc.invalidateQueries({ queryKey: messagingKeys.conversation(activeId) });
          });
      }
      void flushOutbox(qc);
    };
    const onDisconnect = () => store().set({ connection: "offline" });
    const onReconnectAttempt = () => store().set({ connection: "reconnecting" });
    const onMessageCreated = (payload: { message: Message }) => {
      if (!payload?.message) return;
      upsertMessage(qc, payload.message);
      if (payload.message.clientMessageId) store().removeOutbox(payload.message.clientMessageId);
      invalidateLists(qc);
      const activeId = store().activeId;
      if (activeId === payload.message.conversationId && payload.message.senderId !== meRef.current) {
        void socketEvents.delivered(activeId, payload.message.sequence);
      }
    };
    const onMessageUpdated = (payload: { message: Message }) => {
      if (payload?.message) upsertMessage(qc, payload.message);
    };
    const onMessageDeleted = (payload: { conversationId: string; messageId: string }) => {
      patchMessage(qc, payload.conversationId, payload.messageId, {
        deleted: true, body: "", linkUrl: null, attachments: [],
      });
      invalidateLists(qc);
    };
    const onReaction = (payload: {
      conversationId: string; messageId: string;
      reactions: { emoji: string; count: number; userIds: string[] }[];
    }) => {
      patchMessage(qc, payload.conversationId, payload.messageId, {
        reactions: payload.reactions.map((r) => ({
          ...r, byMe: Boolean(meRef.current && r.userIds.includes(meRef.current)),
        })),
      });
    };
    const onReceipt = (payload: {
      conversationId: string; userId: string;
      deliveredUpToSequence: number; readUpToSequence: number | null;
    }) => {
      qc.setQueryData<Conversation>(messagingKeys.conversation(payload.conversationId), (c) =>
        c ? {
          ...c,
          participants: c.participants.map((p) => p.userId === payload.userId ? {
            ...p,
            deliveredUpToSequence: Math.max(p.deliveredUpToSequence, payload.deliveredUpToSequence),
            readUpToSequence: payload.readUpToSequence === null
              ? p.readUpToSequence
              : Math.max(p.readUpToSequence, payload.readUpToSequence),
          } : p),
        } : c);
    };
    const onTyping = (payload: { conversationId: string; typing: { userId: string; name: string }[] }) => {
      store().setTyping(payload.conversationId, payload.typing.filter((t) => t.userId !== meRef.current));
    };
    const onPresence = (payload: { userId: string; online: boolean; lastSeenAt: string | null }) => {
      store().setPresence(payload.userId, { online: payload.online, lastSeenAt: payload.lastSeenAt });
    };
    const onConversationUpdated = () => invalidateLists(qc);
    const onConversationRemoved = (payload: { conversationId: string }) => {
      if (store().activeId === payload.conversationId) store().selectConversation(null);
      qc.removeQueries({ queryKey: messagingKeys.messages(payload.conversationId) });
      qc.removeQueries({ queryKey: messagingKeys.conversation(payload.conversationId) });
      invalidateLists(qc);
    };
    const onInvitation = () => {
      void qc.invalidateQueries({ queryKey: messagingKeys.invitations });
      invalidateLists(qc);
    };
    const onUnread = () => invalidateLists(qc);
    const onSessionExpired = () => {
      disconnectSocket();
      store().resetPrivateState();
      qc.removeQueries({ queryKey: messagingKeys.all });
      void qc.invalidateQueries({ queryKey: ["me"] });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.io.on("reconnect_attempt", onReconnectAttempt);
    socket.on("message:created", onMessageCreated);
    socket.on("message:updated", onMessageUpdated);
    socket.on("message:deleted", onMessageDeleted);
    socket.on("reaction:updated", onReaction);
    socket.on("receipt:updated", onReceipt);
    socket.on("typing:updated", onTyping);
    socket.on("presence:updated", onPresence);
    socket.on("conversation:updated", onConversationUpdated);
    socket.on("conversation:removed", onConversationRemoved);
    socket.on("invitation:created", onInvitation);
    socket.on("notification:created", onUnread);
    socket.on("unread:updated", onUnread);
    socket.on("session:expired", onSessionExpired);
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.io.off("reconnect_attempt", onReconnectAttempt);
      socket.off("message:created", onMessageCreated);
      socket.off("message:updated", onMessageUpdated);
      socket.off("message:deleted", onMessageDeleted);
      socket.off("reaction:updated", onReaction);
      socket.off("receipt:updated", onReceipt);
      socket.off("typing:updated", onTyping);
      socket.off("presence:updated", onPresence);
      socket.off("conversation:updated", onConversationUpdated);
      socket.off("conversation:removed", onConversationRemoved);
      socket.off("invitation:created", onInvitation);
      socket.off("notification:created", onUnread);
      socket.off("unread:updated", onUnread);
      socket.off("session:expired", onSessionExpired);
      disconnectSocket();
      store().set({ connection: "offline" });
    };
  }, [qc, userId, anonymous]);

  return <>{children}</>;
}

/** Logout/account switch: disconnect + drop every private messaging cache. */
export function clearMessagingSession(qc: ReturnType<typeof useQueryClient>): void {
  disconnectSocket();
  useInboxStore.getState().resetPrivateState();
  qc.removeQueries({ queryKey: messagingKeys.all });
}
