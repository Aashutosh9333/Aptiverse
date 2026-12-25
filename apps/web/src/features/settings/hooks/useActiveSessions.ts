"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useActiveSessions() {
  const sessions = useSettingsStore((s) => s.sessions);
  const revokeSession = useSettingsStore((s) => s.revokeSession);
  return { sessions, revokeSession };
}
