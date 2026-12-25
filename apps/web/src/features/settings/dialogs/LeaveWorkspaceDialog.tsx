"use client";
import { Btn, DialogShell } from "../components/SettingsCard";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function LeaveWorkspaceDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const payload = useSettingsStore((s) => s.dialogPayload);
  const loadOrganizations = useSettingsStore((s) => s.loadOrganizations);
  const setToast = useSettingsStore((s) => s.setToast);
  const { memberships } = useConnectedAccounts();
  const membership = memberships.find((m) => m.id === payload);
  const leave = async () => {
    if (!payload) return;
    try {
      await settingsApi.leaveOrganization(payload);
      await loadOrganizations().catch(() => {});
      closeDialog(); setToast(`You left ${membership?.name ?? "the organization"}.`);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not leave.");
      closeDialog();
    }
  };
  return (
    <DialogShell title="Leave Organization"
      desc={`You will lose access to ${membership?.name ?? "this organization"}. Your personal data and evidence records are not affected.`} onClose={closeDialog}>
      <div className="flex gap-2"><Btn className="flex-1" onClick={closeDialog}>Cancel</Btn>
      <Btn variant="danger" className="flex-1" onClick={leave}>Leave Organization</Btn></div>
    </DialogShell>
  );
}
