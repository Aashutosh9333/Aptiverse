"use client";
import { Btn, DialogShell } from "../../shared/components/community-ui";
import { useCommunityStore } from "../../store/community-ui.store";
import { useAcceptedAnswer } from "../../hooks/useAcceptedAnswer";
export function RemoveAcceptedAnswerDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const set = useCommunityStore((s) => s.set);
  const { apply } = useAcceptedAnswer();
  if (dialog !== "remove-accepted") return null;
  return (
    <DialogShell title="Remove accepted answer?" onClose={() => set({ dialog: null })}>
      <p className="text-sm leading-relaxed text-muted">The question returns to <strong className="text-ink">Unanswered</strong> and the answer is unpinned. The answer itself is not deleted.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="danger" onClick={() => void apply(null)}>Remove Acceptance</Btn>
      </div>
    </DialogShell>
  );
}
