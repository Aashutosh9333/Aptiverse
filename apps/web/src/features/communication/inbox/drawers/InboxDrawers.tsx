"use client";
import Link from "next/link";
import { useState } from "react";
import { Ban, Download, FileText, MapPin } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_ROUTES } from "@aptiverse/api-contracts";
import { api } from "@/lib/api";
import {
  flushOutbox, invalidateLists, messagingKeys, useBlocks, useConversation, usePreferences,
} from "../hooks/useMessaging";
import { messagingApi } from "../services/messaging.api";
import { newClientMessageId, useInboxStore } from "../store/inbox-ui.store";
import type { Audience, MessagingPreferences } from "../types/messaging.types";
import { formatBytes, lastSeenLabel } from "../utils/format";
import { btn, DrawerShell } from "../components/inbox-ui";
import { ConversationAvatar } from "../conversations/ConversationAvatar";
import { ConversationDetailsBody } from "../details/ConversationDetailsPanel";

export function AttachmentPreviewDrawer() {
  const s = useInboxStore();
  if (s.drawer !== "attachment" || !s.previewAttachment) return null;
  const att = s.previewAttachment;
  const close = () => s.set({ drawer: null, previewAttachment: null, previewSenderName: null });
  return (
    <DrawerShell title="File Preview" onClose={close}>
      {att.kind === "IMAGE" ? (
        <img src={att.downloadUrl} alt={att.fileName} className="w-full rounded-xl object-contain" />
      ) : (
        <div className="flex h-48 items-center justify-center rounded-xl bg-surface-subtle text-muted"><FileText size={44} /></div>
      )}
      <p className="mt-3 text-sm font-semibold text-ink">{att.fileName}</p>
      <dl className="mt-2 space-y-1 text-xs text-muted">
        <div className="flex justify-between"><dt>Size</dt><dd className="font-medium text-ink">{formatBytes(att.sizeBytes)}</dd></div>
        <div className="flex justify-between"><dt>Type</dt><dd className="font-medium text-ink">{att.mimeType}</dd></div>
        {s.previewSenderName && (
          <div className="flex justify-between"><dt>Shared by</dt><dd className="font-medium text-ink">{s.previewSenderName}</dd></div>
        )}
      </dl>
      <p className="mt-3 text-[11px] text-muted">
        Private attachment — the download is authorized for conversation participants only.
        Only open files from people you trust.
      </p>
      <a
        href={att.downloadUrl} download={att.fileName}
        className="mt-3 inline-flex items-center gap-1.5 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white"
      >
        <Download size={15} /> Download
      </a>
    </DrawerShell>
  );
}

export function ConversationDetailsDrawer({ meId }: { meId: string }) {
  const s = useInboxStore();
  if (s.drawer !== "details") return null;
  return (
    <DrawerShell title="Conversation Details" onClose={() => s.set({ drawer: null })}>
      <ConversationDetailsBody meId={meId} />
    </DrawerShell>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <button
        role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? "bg-primary-filled" : "bg-surface-subtle"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${value ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

function AudienceSelect({ label, hint, value, onChange }: {
  label: string; hint: string; value: Audience; onChange: (v: Audience) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <select
        aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Audience)}
        className="rounded-[10px] border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink"
      >
        <option value="everyone">Everyone</option>
        <option value="connections">Connections</option>
        <option value="nobody">Nobody</option>
      </select>
    </div>
  );
}

export function InboxSettingsDrawer({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const preferences = usePreferences(enabled && s.drawer === "settings");
  const blocks = useBlocks(enabled && s.drawer === "settings");
  const patch = useMutation({
    mutationFn: (input: Partial<MessagingPreferences>) => messagingApi.patchPreferences(input),
    onSuccess: (r) => qc.setQueryData(messagingKeys.preferences, r.item),
    onError: (err) => s.notify(err instanceof Error ? err.message : "Could not save preferences."),
  });
  const unblock = useMutation({
    mutationFn: (userId: string) => messagingApi.unblock(userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: messagingKeys.blocks });
      invalidateLists(qc);
      s.notify("User unblocked.");
    },
  });
  if (s.drawer !== "settings") return null;
  const prefs = preferences.data;
  return (
    <DrawerShell title="Inbox Settings" onClose={() => s.set({ drawer: null })}>
      {preferences.isLoading && <p className="text-sm text-muted">Loading preferences…</p>}
      {preferences.isError && <p className="text-sm text-error-strong">Could not load preferences.</p>}
      {prefs && (
        <div className="divide-y divide-border">
          <Toggle label="Message notifications" hint="Notify me about new messages (muted conversations stay silent)."
            value={prefs.messageNotifications} onChange={(v) => patch.mutate({ messageNotifications: v })} />
          <Toggle label="Message requests" hint="People outside your connections can send a request you accept or decline."
            value={prefs.messageRequests} onChange={(v) => patch.mutate({ messageRequests: v })} />
          <Toggle label="Read receipts" hint="Let senders see when you have read their messages."
            value={prefs.readReceipts} onChange={(v) => patch.mutate({ readReceipts: v })} />
          <Toggle label="Typing indicators" hint="Share when you are typing in a conversation."
            value={prefs.typingIndicators} onChange={(v) => patch.mutate({ typingIndicators: v })} />
          <Toggle label="Enter to send" hint="Enter sends; Shift + Enter adds a new line. (This device only.)"
            value={s.enterToSend} onChange={(v) => s.set({ enterToSend: v })} />
          <AudienceSelect label="Direct messages" hint="Who can start a direct conversation with you."
            value={prefs.directMessages} onChange={(v) => patch.mutate({ directMessages: v })} />
          <AudienceSelect label="Recruiter messages" hint="Who can message you about applications."
            value={prefs.recruiterMessages} onChange={(v) => patch.mutate({ recruiterMessages: v })} />
          <AudienceSelect label="Group invitations" hint="Who can invite you to groups."
            value={prefs.groupInvitations} onChange={(v) => patch.mutate({ groupInvitations: v })} />
          <AudienceSelect label="Presence visibility" hint="Who can see when you are online."
            value={prefs.presenceVisibility} onChange={(v) => patch.mutate({ presenceVisibility: v })} />
        </div>
      )}
      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="text-sm font-semibold text-ink">Connection</p>
        <p className="mt-0.5 text-xs text-muted">
          Status: <strong className="text-ink">{s.connection}</strong>.
          Queued messages send automatically after reconnect sync; nothing is silently dropped.
        </p>
        {s.outbox.length > 0 && (
          <button
            className="mt-2 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white"
            onClick={() => {
              s.outbox.filter((e) => e.status === "failed").forEach((e) =>
                s.updateOutbox(e.clientMessageId, { status: "pending", error: undefined }));
              void flushOutbox(qc);
            }}
          >
            Retry {s.outbox.length} queued message(s)
          </button>
        )}
      </div>
      <section className="mt-4">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">Blocked users</h3>
        {(blocks.data ?? []).length === 0 ? (
          <p className="mt-1 text-xs text-muted">You have not blocked anyone.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {blocks.data!.map((b) => (
              <li key={b.user.userId} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
                <ConversationAvatar name={b.user.name} avatarUrl={b.user.avatarUrl} size={32} />
                <span className="min-w-0 flex-1 truncate text-sm text-ink">{b.user.name}</span>
                <button className="text-xs font-semibold text-primary-strong hover:underline" onClick={() => unblock.mutate(b.user.userId)}>
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-3 text-[11px] text-muted">
        Messages are protected in transit (TLS) and access-controlled at rest; they are not
        end-to-end encrypted, so moderation can review reported content. No voice/video calling in the initial Beta.
      </p>
    </DrawerShell>
  );
}

export function ParticipantProfileDrawer({ meId }: { meId: string }) {
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, s.drawer === "participant");
  if (s.drawer !== "participant" || !s.targetParticipantId) return null;
  const person = conversationQuery.data?.participants.find((p) => p.userId === s.targetParticipantId);
  const close = () => s.set({ drawer: null });
  const presence = s.presence[s.targetParticipantId];
  return (
    <DrawerShell title="Participant Profile" onClose={close}>
      {!person ? <p className="text-sm text-muted">Participant not found in this conversation.</p> : (
        <>
          <div className="text-center">
            <div className="flex justify-center">
              <ConversationAvatar name={person.name} avatarUrl={person.avatarUrl} size={72} online={presence?.online} />
            </div>
            <p className="mt-2 font-display text-lg font-bold text-ink">{person.name}</p>
            <p className="text-sm text-muted">{person.role}{person.handle ? ` · @${person.handle}` : ""}</p>
            {person.headline && <p className="mt-1 text-sm text-ink">{person.headline}</p>}
            {presence && (
              <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted">
                <MapPin size={12} /> {presence.online ? "Online now" : lastSeenLabel(presence.lastSeenAt)}
              </p>
            )}
          </div>
          <div className="mt-5 space-y-2">
            {person.handle && (
              <Link href={`/p/${person.handle}`} className={`${btn} w-full justify-center`}>View Public Portfolio</Link>
            )}
            {person.userId !== meId && (
              <button
                className="flex w-full items-center justify-center gap-1.5 rounded-[10px] border border-error px-3.5 py-2 text-sm font-semibold text-error-strong hover:bg-error-soft"
                onClick={() => s.set({ drawer: null, dialog: "block-user", targetParticipantId: person.userId })}
              >
                <Ban size={15} /> Block {person.name}
              </button>
            )}
            <p className="pt-1 text-center text-[11px] text-muted">Contact details are never shared without consent.</p>
          </div>
        </>
      )}
    </DrawerShell>
  );
}

interface MyProjectItem {
  projectId: string; slug: string; status: string;
  project: { title: string; summary?: string };
}

export function ShareRecordDrawer() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const [link, setLink] = useState("");
  const projects = useQuery({
    queryKey: ["messaging", "my-projects"],
    enabled: s.drawer === "share-project",
    queryFn: () => api<{ items: MyProjectItem[] }>(`${API_ROUTES.myProjects}?limit=50`).then((r) => r.items),
    staleTime: 30_000,
  });
  if (s.drawer !== "share-project") return null;
  const close = () => s.set({ drawer: null });
  const share = (url: string, title: string) => {
    if (!s.activeId) return;
    s.enqueue({
      clientMessageId: newClientMessageId(),
      conversationId: s.activeId,
      type: "LINK",
      body: title,
      linkUrl: url,
      attempts: 0, status: "pending",
      createdAt: new Date().toISOString(),
    });
    close();
    void flushOutbox(qc);
    s.notify("Link shared in this conversation.");
  };
  return (
    <DrawerShell title="Share Project" onClose={close}>
      <p className="text-xs text-muted">Projects are shared as links to the live record, not copies. Recipients still need their own access.</p>
      <div className="mt-3 space-y-2">
        {projects.isLoading && <p className="text-sm text-muted">Loading your projects…</p>}
        {projects.isError && <p className="text-sm text-error-strong">Could not load your projects.</p>}
        {projects.data?.length === 0 && <p className="text-sm text-muted">No projects yet — paste a link below instead.</p>}
        {projects.data?.map((item) => (
          <div key={item.projectId} className="rounded-xl border border-border p-3">
            <p className="text-sm font-semibold text-ink">{item.project.title}</p>
            <p className="truncate text-xs text-muted">{item.project.summary ?? item.status}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-strong">{item.status}</span>
              <button
                onClick={() => share(`/projects/${item.slug}`, item.project.title)}
                className="rounded-[10px] bg-primary-filled px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Share
              </button>
            </div>
          </div>
        ))}
      </div>
      <label className="mb-1 mt-4 block text-xs font-semibold uppercase tracking-wide text-muted" htmlFor="share-link">
        Or paste a link
      </label>
      <div className="flex gap-2">
        <input
          id="share-link" value={link} onChange={(e) => setLink(e.target.value)}
          placeholder="https://… or /projects/…"
          className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
        />
        <button
          disabled={!link.trim()}
          onClick={() => share(link.trim(), link.trim())}
          className="shrink-0 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Share
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-muted">Links are not fetched or previewed by the server.</p>
    </DrawerShell>
  );
}
