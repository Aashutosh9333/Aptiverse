"use client";
import Link from "next/link";
import { FileText, Link2, X } from "lucide-react";
import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  flattenMessages, invalidateLists, messagingKeys, setConversationCache,
  useConversation, useMessages,
} from "../hooks/useMessaging";
import { messagingApi } from "../services/messaging.api";
import { useInboxStore } from "../store/inbox-ui.store";
import { CATEGORY_BY_TYPE, isGroupLike, otherParticipant } from "../types/messaging.types";
import { formatBytes, lastSeenLabel } from "../utils/format";
import { btn, card, iconBtn } from "../components/inbox-ui";
import { ConversationAvatar } from "../conversations/ConversationAvatar";

function Row({ label, value, action }: { label: string; value: string; action: () => void }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-xs">
      <span className="text-muted">{label}</span>
      <button className="font-semibold text-primary-strong hover:underline" onClick={action}>{value}</button>
    </div>
  );
}

export function ConversationDetailsBody({ meId }: { meId: string }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, true);
  const messagesQuery = useMessages(s.activeId, true);
  const conversation = conversationQuery.data;
  const messages = useMemo(() => flattenMessages(messagesQuery.data), [messagesQuery.data]);
  const prefMutation = useMutation({
    mutationFn: (action: "mute" | "pin" | "archive") =>
      action === "mute" ? messagingApi.setMuted(conversation!.id, !conversation!.me.muted)
      : action === "pin" ? messagingApi.setPinned(conversation!.id, !conversation!.me.pinned)
      : messagingApi.setArchived(conversation!.id, !conversation!.me.archived),
    onSuccess: (r) => setConversationCache(qc, r.item),
  });
  const unblockMutation = useMutation({
    mutationFn: (userId: string) => messagingApi.unblock(userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: messagingKeys.blocks });
      if (s.activeId) void qc.invalidateQueries({ queryKey: messagingKeys.conversation(s.activeId) });
      invalidateLists(qc);
      s.notify("User unblocked.");
    },
  });
  if (!conversation) return <p className="text-sm text-muted">Select a conversation to see details.</p>;
  const other = otherParticipant(conversation, meId);
  const otherPresence = other ? s.presence[other.userId] : undefined;
  const sharedDocs = messages.filter((m) => !m.deleted && m.attachments.length > 0);
  const sharedLinks = messages.filter((m) => !m.deleted && m.type === "LINK" && m.linkUrl);
  const activeParticipants = conversation.participants.filter((p) => p.status === "ACTIVE");
  return (
    <div className="space-y-5">
      <div className="text-center">
        <div className="flex justify-center">
          <ConversationAvatar name={conversation.title} avatarUrl={conversation.avatarUrl} isGroup={isGroupLike(conversation)} size={64} online={otherPresence?.online} />
        </div>
        <p className="mt-2 font-display text-base font-bold text-ink">{conversation.title}</p>
        <p className="text-xs text-muted">
          {conversation.type === "DIRECT"
            ? otherPresence ? (otherPresence.online ? "Online" : lastSeenLabel(otherPresence.lastSeenAt)) : other?.headline || conversation.subtitle
            : conversation.subtitle}
        </p>
        {conversation.description && <p className="mt-1 text-xs text-muted">{conversation.description}</p>}
        {conversation.isDemo && <p className="mt-1 text-xs font-medium text-warning-strong">Demo conversation (fictional)</p>}
        <div className="mt-3 flex justify-center gap-2">
          {other && (
            <button className={btn} onClick={() => s.set({ drawer: "participant", targetParticipantId: other.userId })}>View Profile</button>
          )}
          {conversation.context?.href && <Link className={btn} href={conversation.context.href}>View Record</Link>}
        </div>
      </div>

      <section>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Conversation Context</h3>
        <dl className="mt-2 space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <dt className="shrink-0 text-muted">Category</dt>
            <dd className="text-right font-medium text-ink">{CATEGORY_BY_TYPE[conversation.type]}</dd>
          </div>
          {conversation.context && (
            <>
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <dt className="shrink-0 text-muted">Related record</dt>
                <dd className="text-right font-medium text-ink">{conversation.context.title}</dd>
              </div>
              {conversation.context.status && (
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <dt className="shrink-0 text-muted">Current stage</dt>
                  <dd className="text-right font-medium text-primary-strong">{conversation.context.status}</dd>
                </div>
              )}
            </>
          )}
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <dt className="shrink-0 text-muted">Started</dt>
            <dd className="text-right font-medium text-ink">{new Date(conversation.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}</dd>
          </div>
        </dl>
        {conversation.context?.subtitle && <p className="mt-1.5 text-xs text-muted">{conversation.context.subtitle}</p>}
        {conversation.context?.href && (
          <Link href={conversation.context.href} className="mt-2 inline-block text-xs font-semibold text-primary-strong hover:underline">View related record →</Link>
        )}
      </section>

      <section>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Shared Items Summary</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-surface-subtle px-3 py-2.5 text-xs font-medium text-ink">Documents ({sharedDocs.reduce((n, m) => n + m.attachments.length, 0)})</div>
          <div className="rounded-xl bg-surface-subtle px-3 py-2.5 text-xs font-medium text-ink">Links ({sharedLinks.length})</div>
        </div>
        <p className="mt-1 text-[11px] text-muted">Counts cover loaded history; search finds older items.</p>
      </section>

      {sharedDocs.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Shared Documents</h3>
          {sharedDocs.flatMap((m) => m.attachments.map((a) => (
            <button
              key={a.id}
              className="flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-left hover:bg-surface-subtle"
              onClick={() => s.set({ drawer: "attachment", previewAttachment: a, previewSenderName: m.sender?.name ?? "Member" })}
            >
              <FileText size={15} className="shrink-0 text-primary-strong" />
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-ink">{a.fileName}</span>
                <span className="block text-[11px] text-muted">{formatBytes(a.sizeBytes)}</span>
              </span>
            </button>
          )))}
        </section>
      )}

      {sharedLinks.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Shared Links & Resources</h3>
          {sharedLinks.map((m) => (
            <div key={m.id} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2.5">
              <Link2 size={15} className="shrink-0 text-primary-strong" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink">{m.body || m.linkUrl}</span>
                <span className="block truncate text-[11px] text-muted">{m.linkUrl}</span>
              </span>
              {m.linkUrl?.startsWith("/") ? (
                <Link href={m.linkUrl} className="shrink-0 text-xs font-semibold text-primary-strong hover:underline">Open</Link>
              ) : (
                <a href={m.linkUrl ?? "#"} target="_blank" rel="noopener noreferrer nofollow" className="shrink-0 text-xs font-semibold text-primary-strong hover:underline">Open</a>
              )}
            </div>
          ))}
        </section>
      )}

      <section>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Participants ({activeParticipants.length})</h3>
        <ul className="mt-2 space-y-1">
          {conversation.participants.map((p) => (
            <li key={p.userId}>
              <button
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-surface-subtle"
                onClick={() => s.set({ drawer: "participant", targetParticipantId: p.userId })}
              >
                <ConversationAvatar name={p.name} avatarUrl={p.avatarUrl} size={32} online={s.presence[p.userId]?.online} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-ink">
                    {p.name}{p.userId === meId ? " (You)" : ""}{p.status !== "ACTIVE" ? ` · ${p.status.toLowerCase()}` : ""}
                  </span>
                  <span className="block truncate text-[11px] text-muted">{p.role}{p.headline ? ` · ${p.headline}` : ""}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Preferences</h3>
        <Row label="Notifications" value={conversation.me.muted ? "Muted" : "On"} action={() => prefMutation.mutate("mute")} />
        <Row label="Pinned" value={conversation.me.pinned ? "Yes" : "No"} action={() => prefMutation.mutate("pin")} />
        <Row label="Archived" value={conversation.me.archived ? "Yes" : "No"} action={() => prefMutation.mutate("archive")} />
        {conversation.blockedByMe && other && (
          <Row label="Blocked" value="Unblock" action={() => unblockMutation.mutate(other.userId)} />
        )}
        <p className="mt-1 text-[11px] text-muted">Pin, mute and archive are participant-specific preferences.</p>
      </section>
    </div>
  );
}

export function ConversationDetailsPanel({ meId }: { meId: string }) {
  const set = useInboxStore((s) => s.set);
  return (
    <div className={`${card} flex h-full flex-col`}>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-display text-base font-bold text-ink">Conversation Details</h2>
        <button className={iconBtn} aria-label="Close details" onClick={() => set({ detailsOpen: false })}><X size={16} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4"><ConversationDetailsBody meId={meId} /></div>
    </div>
  );
}
