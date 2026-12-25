"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function usePrivacyPreferences() {
  const privacy = useSettingsStore((s) => s.privacy);
  const messaging = useSettingsStore((s) => s.messaging);
  const blocked = useSettingsStore((s) => s.blocked);
  const patch = useSettingsStore((s) => s.patch);
  const unblock = useSettingsStore((s) => s.unblock);
  return { privacy, messaging, blocked, patch, unblock };
}
