"use client";
import { Btn, DialogShell } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
export function AddPhoneDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  return (
    <DialogShell title="Add Phone Number" onClose={closeDialog}>
      <p className="text-sm text-muted">Phone sign-in is not available on this deployment yet. Email, Google and GitHub sign-in remain available.</p>
      <Btn variant="primary" className="mt-4 w-full" onClick={closeDialog}>Done</Btn>
    </DialogShell>
  );
}
