"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useAccountProfile() {
  const profile = useSettingsStore((s) => s.profile);
  const email = useSettingsStore((s) => s.email);
  const phone = useSettingsStore((s) => s.phone);
  const avatarUrl = useSettingsStore((s) => s.avatarUrl);
  const saveProfile = useSettingsStore((s) => s.saveProfile);
  return { profile, email, phone, avatarUrl, saveProfile };
}
