"use client";
import { Btn, DialogShell } from "../components/SettingsCard";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { useSettingsStore } from "../store/settings-ui.store";
export function UnsavedChangesDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const { confirmLeaveSection } = useUnsavedChanges();
  return (
    <DialogShell title="Unsaved Changes" desc="You have unsaved profile changes. Leave this section and discard them?" onClose={closeDialog}>
      <div className="flex gap-2">
        <Btn className="flex-1" onClick={closeDialog}>Keep Editing</Btn>
        <Btn variant="danger" className="flex-1" onClick={confirmLeaveSection}>Discard Changes</Btn>
      </div>
    </DialogShell>
  );
}
