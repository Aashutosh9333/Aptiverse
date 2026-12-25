"use client";
import { Btn } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import type { DeviceSession } from "../types/session.types";
export function SessionActions({ session }: { session: DeviceSession }) {
  const openDialog = useSettingsStore((s) => s.openDialog);
  if (session.current) return <span className="text-xs text-muted">Current session cannot be revoked here</span>;
  return <Btn onClick={() => openDialog("revokeSession", session.id)}>Revoke</Btn>;
}
