"use client";
import { Btn, DialogShell } from "../../shared/components/community-ui";
import { useCommunityStore } from "../../store/community-ui.store";
import { useDraftStore } from "../../store/contribution-draft.store";
export function DiscardDraftDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const set = useCommunityStore((s) => s.set);
  if (dialog !== "discard-draft") return null;
  return (
    <DialogShell title="Discard saved draft?" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">Your locally autosaved draft for this discussion will be cleared from this device.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Keep Draft</Btn>
        <Btn variant="danger" onClick={() => {
          Object.keys(useDraftStore.getState().drafts).forEach((k) => useDraftStore.getState().clearDraft(k));
          set({ dialog: null });
          useCommunityStore.getState().notify("Draft discarded.");
        }}>Discard Draft</Btn>
      </div>
    </DialogShell>
  );
}
