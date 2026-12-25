"use client";
import { DialogShell } from "../components/SettingsCard";
import { RecoveryCodesPanel } from "../security/RecoveryCodesPanel";
import { useSettingsStore } from "../store/settings-ui.store";
export function RecoveryCodesDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  return (
    <DialogShell title="Recovery Codes" desc="Keep these somewhere safe. Each code works once." onClose={closeDialog}>
      <RecoveryCodesPanel onDone={closeDialog} />
    </DialogShell>
  );
}
