"use client";
import { Btn, DialogShell } from "../../shared/components/community-ui";
import { useCommunityStore } from "../../store/community-ui.store";
import { useAcceptedAnswer } from "../../hooks/useAcceptedAnswer";
export function ChangeAcceptedAnswerDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const activeAnswerId = useCommunityStore((s) => s.activeAnswerId);
  const set = useCommunityStore((s) => s.set);
  const { apply } = useAcceptedAnswer();
  if (dialog !== "change-accepted" || !activeAnswerId) return null;
  return (
    <DialogShell title="Change accepted answer?" onClose={() => set({ dialog: null })}>
      <p className="text-sm leading-relaxed text-muted">Another answer is currently accepted. Accepting this one replaces it — the backend enforces one active solution per question transactionally.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Keep current</Btn>
        <Btn variant="primary" onClick={() => void apply(activeAnswerId)}>Change Accepted Answer</Btn>
      </div>
    </DialogShell>
  );
}
