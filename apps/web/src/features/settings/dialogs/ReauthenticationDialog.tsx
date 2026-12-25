"use client";
import { DialogShell } from "../components/SettingsCard";
import { ReauthenticationForm } from "../security/ReauthenticationForm";
import { useSettingsStore } from "../store/settings-ui.store";
export function ReauthenticationDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const completeReauth = useSettingsStore((s) => s.completeReauth);
  return (
    <DialogShell title="Confirm It's You" desc="This is a sensitive action. Reauthenticate to continue." onClose={closeDialog}>
      <ReauthenticationForm onConfirm={() => completeReauth()} onCancel={closeDialog} />
    </DialogShell>
  );
}
