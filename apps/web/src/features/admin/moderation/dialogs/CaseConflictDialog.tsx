"use client";
import { Dialog, Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseConflictDialog() {
  const dialog = useModerationStore((s) => s.dialog);
  const close = useModerationStore((s) => s.closeOverlays);
  const version = useModerationStore((s) => s.caseData.version);
  if (dialog !== "conflict") return null;
  return (
    <Dialog title="Concurrent Update Conflict" onClose={close}>
      <div className="space-y-3 text-sm">
        <p className="text-ink">
          Another moderator updated this case while you were working (case version {version}). Your change was
          not applied, so no investigation work was overwritten.
        </p>
        <p className="text-muted">Reload the latest case state, review the new timeline events, then re-apply your change. Optimistic concurrency is enforced server-side.</p>
        <div className="flex gap-2"><Btn variant="primary" onClick={close}>Reload Latest Case</Btn><Btn onClick={close}>Dismiss</Btn></div>
      </div>
    </Dialog>
  );
}
