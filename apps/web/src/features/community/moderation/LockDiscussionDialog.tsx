"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Btn, DialogShell, inputCls } from "../shared/components/community-ui";
import { useThreadActions, useThreadData } from "../hooks/useCommunity";
import { useCommunityStore } from "../store/community-ui.store";

export function LockDiscussionDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const set = useCommunityStore((s) => s.set);
  const { discussion: d } = useThreadData();
  const actions = useThreadActions();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  if (dialog !== "lock" || !d) return null;
  const locked = d.locked;
  return (
    <DialogShell title={locked ? "Unlock discussion?" : "Lock discussion?"} onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">{locked
        ? "Answers and replies will be enabled again."
        : "New answers and replies will be disabled. Existing contributions stay readable."}</p>
      <label className="mt-3 block text-sm font-medium text-ink">Reason (optional)
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={`${inputCls} mt-1`} />
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="primary" disabled={pending} onClick={async () => {
          setPending(true);
          try {
            const res = await actions.moderate({
              kind: "thread", id: d.id, action: locked ? "unlock" : "lock",
              reason: reason.trim() || undefined,
            });
            if (res !== null) set({ dialog: null });
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Applying…" : locked ? "Unlock" : "Lock Discussion"}</Btn>
      </div>
    </DialogShell>
  );
}

/** Generic moderator action with reason (pin/unpin/restrict/remove/restore). */
export function ModerationActionDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const request = useCommunityStore((s) => s.moderationRequest);
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  if (dialog !== "moderate" || !request) return null;
  const destructive = request.action === "remove" || request.action === "restrict";
  return (
    <DialogShell title={`${request.label}?`} onClose={() => set({ dialog: null, moderationRequest: null })}>
      <p className="text-sm text-muted">
        This moderator action is recorded with your reason and applied immediately.
      </p>
      <label className="mt-3 block text-sm font-medium text-ink">Reason
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
          placeholder="Why is this action needed?" className={`${inputCls} mt-1`} />
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null, moderationRequest: null })}>Cancel</Btn>
        <Btn variant={destructive ? "danger" : "primary"} disabled={pending} onClick={async () => {
          setPending(true);
          try {
            const res = await actions.moderate({
              kind: request.kind, id: request.id, action: request.action,
              reason: reason.trim() || undefined,
            });
            if (res !== null) set({ dialog: null, moderationRequest: null });
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Applying…" : request.label}</Btn>
      </div>
    </DialogShell>
  );
}

export function DeleteThreadDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const set = useCommunityStore((s) => s.set);
  const { discussion: d } = useThreadData();
  const actions = useThreadActions();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  if (dialog !== "delete-thread" || !d) return null;
  return (
    <DialogShell title="Delete this discussion?" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">“{d.title}” and its replies will be removed. This cannot be undone.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Keep it</Btn>
        <Btn variant="danger" disabled={pending} onClick={async () => {
          setPending(true);
          try {
            const res = await actions.deleteThread(d.id);
            if (res !== null) { set({ dialog: null }); router.push("/community"); }
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Deleting…" : "Delete Discussion"}</Btn>
      </div>
    </DialogShell>
  );
}
