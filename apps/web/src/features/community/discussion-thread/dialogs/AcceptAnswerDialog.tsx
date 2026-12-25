"use client";
import { Btn, DialogShell } from "../../shared/components/community-ui";
import { useCommunityStore } from "../../store/community-ui.store";
import { useAcceptedAnswer } from "../../hooks/useAcceptedAnswer";
export function AcceptAnswerDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const activeAnswerId = useCommunityStore((s) => s.activeAnswerId);
  const set = useCommunityStore((s) => s.set);
  const { apply } = useAcceptedAnswer();
  if (dialog !== "accept" || !activeAnswerId) return null;
  return (
    <DialogShell title="Accept this answer?" onClose={() => set({ dialog: null })}>
      <p className="text-sm leading-relaxed text-muted">This marks the question as <strong className="text-ink">Solved</strong> and pins the answer as the accepted solution. Only one answer can be accepted at a time, and the author earns +10 community reputation.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="primary" onClick={() => void apply(activeAnswerId)}>Accept Answer</Btn>
      </div>
    </DialogShell>
  );
}
