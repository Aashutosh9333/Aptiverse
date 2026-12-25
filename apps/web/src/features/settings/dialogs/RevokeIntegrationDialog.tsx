"use client";
import { Btn, DialogShell } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
export function RevokeIntegrationDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  return (
    <DialogShell title="Authorized Integrations" onClose={closeDialog}>
      <p className="text-sm text-muted">No third-party integrations are authorized for your account.</p>
      <Btn variant="primary" className="mt-4 w-full" onClick={closeDialog}>Done</Btn>
    </DialogShell>
  );
}
