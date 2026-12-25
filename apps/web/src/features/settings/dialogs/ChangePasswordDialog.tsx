"use client";
import { DialogShell } from "../components/SettingsCard";
import { ChangePasswordForm } from "../security/ChangePasswordForm";
import { useSettingsStore } from "../store/settings-ui.store";
export function ChangePasswordDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const setToast = useSettingsStore((s) => s.setToast);
  const refresh = useSettingsStore((s) => s.refresh);
  return (
    <DialogShell title="Change Password" onClose={closeDialog}>
      <ChangePasswordForm onDone={async () => {
        closeDialog(); setToast("Password updated. Other sessions were revoked.");
        await refresh().catch(() => {});
      }} />
    </DialogShell>
  );
}
