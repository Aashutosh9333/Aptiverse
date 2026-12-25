"use client";
import { Btn, Dialog } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function EditingConflictDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "conflict") return null;
  return (
    <Dialog title="Editing Conflict" onClose={() => s.set({ dialog: null })}>
      <p className="text-sm text-muted"><strong className="text-ink">Sarah Chen</strong> saved draft revision changes 2 minutes ago (demo simulation).
        Your local edits are based on an older revision. Reload to see the latest draft — published versions are never overwritten.</p>
      <div className="mt-4 flex gap-2">
        <Btn variant="primary" onClick={() => { s.set({ dialog: null }); s.notify("Latest draft revision reloaded."); }}>Reload Latest Draft</Btn>
        <Btn onClick={() => s.set({ dialog: null })}>Keep Editing</Btn>
      </div>
    </Dialog>
  );
}
