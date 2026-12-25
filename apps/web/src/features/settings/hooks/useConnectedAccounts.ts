"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useConnectedAccounts() {
  const connected = useSettingsStore((s) => s.connected);
  const integrations = useSettingsStore((s) => s.integrations);
  const memberships = useSettingsStore((s) => s.memberships);
  const invitations = useSettingsStore((s) => s.invitations);
  return { connected, integrations, memberships, invitations };
}
