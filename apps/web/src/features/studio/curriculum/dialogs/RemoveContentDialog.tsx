"use client";
import { Btn, Dialog } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function RemoveContentDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "remove" || !s.removeTarget) return null;
  return (
    <Dialog title="Remove Content" onClose={() => s.set({ dialog: null, removeTarget: null })}>
      <p className="text-sm text-muted">Remove <strong className="text-ink">{s.removeTarget.title}</strong> and its children from the draft revision?
        The published version is not affected.</p>
      <div className="mt-4 flex gap-2">
        <Btn variant="danger" onClick={() => s.removeNode(s.removeTarget!.id)}>Remove from Draft</Btn>
        <Btn onClick={() => s.set({ dialog: null, removeTarget: null })}>Cancel</Btn>
      </div>
    </Dialog>
  );
}
