"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  invalidateLists, messagingKeys, patchMessage, setConversationCache, useConversation,
} from "../hooks/useMessaging";
import { messagingApi } from "../services/messaging.api";
import { newClientMessageId, useInboxStore } from "../store/inbox-ui.store";
import type { UserSearchItem } from "../types/messaging.types";
import { btn, btnDanger, btnPrimary, input, label, Overlay } from "../components/inbox-ui";
import { ConversationAvatar } from "../conversations/ConversationAvatar";

function useUserSearch(q: string) {
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);
  return useQuery({
    queryKey: ["messaging", "users-search", debounced],
    enabled: debounced.trim().length >= 2,
    queryFn: () => messagingApi.searchUsers(debounced.trim()).then((r) => r.items),
    staleTime: 30_000,
  });
}

function UserPicker({ selected, onToggle, multi, initialQuery = "" }: {
  selected: string[]; onToggle: (user: UserSearchItem) => void; multi?: boolean; initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const search = useUserSearch(q);
  return (
    <div>
      <input
        className={input} value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Search people by name or handle…" aria-label="Search people"
      />
      <p className="mt-1 text-[11px] text-muted">Only discoverable profiles are listed. A public profile does not mean unrestricted messages — requests and preferences still apply.</p>
      <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
        {q.trim().length < 2 && <p className="px-2 py-3 text-xs text-muted">Type at least 2 characters.</p>}
        {search.isLoading && <p className="px-2 py-3 text-xs text-muted">Searching…</p>}
        {search.data?.length === 0 && q.trim().length >= 2 && !search.isLoading && (
          <p className="px-2 py-3 text-xs text-muted">No discoverable people match.</p>
        )}
        {search.data?.map((user) => (
          <label key={user.userId} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-surface-subtle">
            <input
              type={multi ? "checkbox" : "radio"} name="inbox-user"
              checked={selected.includes(user.userId)}
              onChange={() => onToggle(user)}
              className="h-4 w-4 accent-primary-filled"
            />
            <ConversationAvatar name={user.name} avatarUrl={user.avatarUrl} size={32} />
            <span className="min-w-0 text-sm text-ink">
              {user.name}
              <span className="block truncate text-xs text-muted">
                {user.handle ? `@${user.handle} · ` : ""}{user.headline || "Aptiverse member"}
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function NewMessageDialog() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const [selected, setSelected] = useState<UserSearchItem | null>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => messagingApi.createDirect(selected!.userId,
      body.trim() ? { clientMessageId: newClientMessageId(), body: body.trim() } : undefined),
    onSuccess: (result) => {
      s.set({ dialog: null });
      setSelected(null); setBody("");
      if (result.outcome === "request") {
        s.notify("Message request sent — they can accept or decline before the conversation opens.");
      } else {
        setConversationCache(qc, result.item);
        s.selectConversation(result.item.id);
        s.notify(`Conversation with ${result.item.title} opened.`);
      }
      invalidateLists(qc);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not start the conversation."),
  });
  if (s.dialog !== "new-message") return null;
  const close = () => s.set({ dialog: null, composeHandle: null });
  return (
    <Overlay title="New Message" onClose={close}>
      <p className={label}>To</p>
      <UserPicker selected={selected ? [selected.userId] : []} onToggle={setSelected} initialQuery={s.composeHandle ?? ""} />
      <label className={`${label} mt-3`} htmlFor="nm-body">Message</label>
      <textarea id="nm-body" className={input} rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your first message…" />
      <p className="mt-1.5 text-xs text-muted">Messaging someone new may send a conversation request until they accept, depending on their preferences.</p>
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnPrimary} disabled={!selected || mutation.isPending} onClick={() => mutation.mutate()}>
          {mutation.isPending ? "Sending…" : "Send Message"}
        </button>
      </div>
    </Overlay>
  );
}

export function CreateGroupDialog() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<UserSearchItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => messagingApi.createGroup({
      title: title.trim(), description: description.trim() || undefined,
      participantIds: selected.map((u) => u.userId),
    }),
    onSuccess: (result) => {
      s.set({ dialog: null });
      setTitle(""); setDescription(""); setSelected([]);
      setConversationCache(qc, result.item);
      s.selectConversation(result.item.id);
      s.notify(`Group “${result.item.title}” created. Invitations were sent — members join when they accept.`);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Could not create the group."),
  });
  if (s.dialog !== "create-group") return null;
  const close = () => s.set({ dialog: null });
  const toggle = (user: UserSearchItem) =>
    setSelected((v) => v.some((u) => u.userId === user.userId) ? v.filter((u) => u.userId !== user.userId) : [...v, user].slice(0, 20));
  return (
    <Overlay title="Create Group" onClose={close}>
      <label className={label} htmlFor="cg-title">Group name</label>
      <input id="cg-title" className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Hackathon Team" />
      <label className={`${label} mt-3`} htmlFor="cg-desc">Description (optional)</label>
      <input id="cg-desc" className={input} value={description} onChange={(e) => setDescription(e.target.value)} />
      <p className={`${label} mt-3`}>Invite participants</p>
      <UserPicker selected={selected.map((u) => u.userId)} onToggle={toggle} multi />
      {selected.length > 0 && <p className="mt-1 text-xs text-muted">{selected.length} selected — they see messages from when they join.</p>}
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnPrimary} disabled={title.trim().length < 2 || selected.length === 0 || mutation.isPending} onClick={() => mutation.mutate()}>
          {mutation.isPending ? "Creating…" : "Create Group"}
        </button>
      </div>
    </Overlay>
  );
}

export function AddParticipantDialog() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, s.dialog === "add-participant");
  const [selected, setSelected] = useState<UserSearchItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => messagingApi.inviteParticipant(s.activeId!, selected!.userId),
    onSuccess: () => {
      s.set({ dialog: null });
      setSelected(null);
      void qc.invalidateQueries({ queryKey: messagingKeys.conversation(s.activeId!) });
      s.notify(`Invitation sent to ${selected?.name}. They join when they accept.`);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Invitation failed."),
  });
  if (s.dialog !== "add-participant") return null;
  const close = () => s.set({ dialog: null });
  return (
    <Overlay title="Add Participant" onClose={close}>
      <p className={label}>Person</p>
      <UserPicker selected={selected ? [selected.userId] : []} onToggle={setSelected} initialQuery={s.composeHandle ?? ""} />
      <p className="mt-1.5 text-xs text-muted">
        Invitations respect the person&apos;s group-invitation preference and blocks.
        New participants see messages from when they join.
        {conversationQuery.data ? ` Current members: ${conversationQuery.data.participantCount}.` : ""}
      </p>
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnPrimary} disabled={!selected || mutation.isPending} onClick={() => mutation.mutate()}>Invite</button>
      </div>
    </Overlay>
  );
}

export function RemoveParticipantDialog({ meId }: { meId: string }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, s.dialog === "remove-participant");
  const [participantId, setParticipantId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => messagingApi.removeParticipant(s.activeId!, participantId),
    onSuccess: () => {
      s.set({ dialog: null });
      setParticipantId("");
      void qc.invalidateQueries({ queryKey: messagingKeys.conversation(s.activeId!) });
      invalidateLists(qc);
      s.notify("Participant removed. They lose access immediately.");
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Removal failed."),
  });
  if (s.dialog !== "remove-participant") return null;
  const close = () => s.set({ dialog: null });
  const members = (conversationQuery.data?.participants ?? []).filter((p) => p.userId !== meId && p.status === "ACTIVE");
  return (
    <Overlay title="Remove Participant" onClose={close}>
      <label className={label} htmlFor="rp-person">Member</label>
      <select id="rp-person" className={input} value={participantId} onChange={(e) => setParticipantId(e.target.value)}>
        <option value="">Choose a member…</option>
        {members.map((p) => <option key={p.userId} value={p.userId}>{p.name} — {p.role}</option>)}
      </select>
      <p className="mt-1.5 text-xs text-muted">They will lose access to this conversation immediately. Their past messages stay.</p>
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnDanger} disabled={!participantId || mutation.isPending} onClick={() => mutation.mutate()}>Remove</button>
      </div>
    </Overlay>
  );
}

export function BlockUserDialog() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, s.dialog === "block-user");
  const person = conversationQuery.data?.participants.find((p) => p.userId === s.targetParticipantId);
  const mutation = useMutation({
    mutationFn: () => messagingApi.block(s.targetParticipantId!),
    onSuccess: () => {
      s.set({ dialog: null, targetParticipantId: null });
      void qc.invalidateQueries({ queryKey: messagingKeys.blocks });
      if (s.activeId) void qc.invalidateQueries({ queryKey: messagingKeys.conversation(s.activeId) });
      invalidateLists(qc);
      s.notify(`${person?.name ?? "User"} blocked — they can no longer message you. They are not notified.`);
    },
    onError: (err) => s.notify(err instanceof Error ? err.message : "Block failed."),
  });
  if (s.dialog !== "block-user" || !s.targetParticipantId) return null;
  const close = () => s.set({ dialog: null, targetParticipantId: null });
  return (
    <Overlay title={`Block ${person?.name ?? "this user"}?`} onClose={close}>
      <p className="text-sm text-muted">
        {person?.name ?? "They"} will no longer be able to message you or send conversation requests,
        and will not see your presence or typing. Existing shared records (applications, reviews,
        evidence) and shared-group history are not erased, and they are not notified.
      </p>
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnDanger} disabled={mutation.isPending} onClick={() => mutation.mutate()}>Block User</button>
      </div>
    </Overlay>
  );
}

export function DeleteMessageDialog() {
  const qc = useQueryClient();
  const s = useInboxStore();
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (scope: "me" | "everyone") => messagingApi.deleteMessage(s.activeId!, s.targetMessageId!, scope),
    onSuccess: (_r, scope) => {
      if (scope === "everyone") {
        patchMessage(qc, s.activeId!, s.targetMessageId!, { deleted: true, body: "", linkUrl: null, attachments: [] });
      } else {
        void qc.invalidateQueries({ queryKey: messagingKeys.messages(s.activeId!) });
      }
      s.set({ dialog: null, targetMessageId: null });
      invalidateLists(qc);
      s.notify(scope === "everyone" ? "Message deleted for everyone." : "Message deleted for you.");
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Delete failed."),
  });
  if (s.dialog !== "delete-message" || !s.targetMessageId) return null;
  const close = () => s.set({ dialog: null, targetMessageId: null });
  return (
    <Overlay title="Delete Message" onClose={close}>
      <p className="text-sm text-muted">
        Delete for everyone removes the content for all participants (sender window: 24 hours).
        A deletion record is kept for moderation audit. Delete for me hides it only for you.
      </p>
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btn} disabled={mutation.isPending} onClick={() => mutation.mutate("me")}>Delete for Me</button>
        <button className={btnDanger} disabled={mutation.isPending} onClick={() => mutation.mutate("everyone")}>Delete for Everyone</button>
      </div>
    </Overlay>
  );
}

const REPORT_CATEGORIES: [string, string][] = [
  ["spam", "Spam"], ["harassment", "Harassment"], ["fraud", "Fraud"],
  ["impersonation", "Impersonation"], ["threat", "Threat"],
  ["inappropriate", "Inappropriate content"], ["other", "Other"],
];

export function ReportMessageDialog({ meId }: { meId: string }) {
  const s = useInboxStore();
  const conversationQuery = useConversation(s.activeId, s.dialog === "report-message");
  const [category, setCategory] = useState("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      const conversation = conversationQuery.data;
      const reported = conversation?.participants.find((p) => p.userId !== meId);
      if (!reported) throw new Error("Could not identify the reported user.");
      return messagingApi.report({
        reportedUserId: reported.userId,
        conversationId: s.activeId ?? undefined,
        messageId: s.targetMessageId ?? undefined,
        category,
        details: details.trim() || undefined,
      });
    },
    onSuccess: () => {
      s.set({ dialog: null, targetMessageId: null });
      setDetails("");
      s.notify("Report submitted — moderation will review it. The sender is not notified.");
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Report failed."),
  });
  if (s.dialog !== "report-message" || !s.targetMessageId) return null;
  const close = () => s.set({ dialog: null, targetMessageId: null });
  return (
    <Overlay title="Report Message" onClose={close}>
      <label className={label} htmlFor="rm-reason">Reason</label>
      <select id="rm-reason" className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
        {REPORT_CATEGORIES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
      <label className={`${label} mt-3`} htmlFor="rm-details">Details (optional)</label>
      <textarea id="rm-details" className={input} rows={3} maxLength={2000} value={details}
        onChange={(e) => setDetails(e.target.value)} placeholder="Anything moderators should know…" />
      <p className="mt-1.5 text-xs text-muted">Reports are confidential. Moderators see the reported message only for this review; no automatic punishment is applied.</p>
      {error && <p className="mt-2 text-xs font-medium text-error-strong" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button className={btn} onClick={close}>Cancel</button>
        <button className={btnPrimary} disabled={mutation.isPending} onClick={() => mutation.mutate()}>Submit Report</button>
      </div>
    </Overlay>
  );
}
