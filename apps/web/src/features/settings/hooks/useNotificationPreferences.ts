"use client";
import { useSettingsStore } from "../store/settings-ui.store";
export function useNotificationPreferences() {
  const notifications = useSettingsStore((s) => s.notifications);
  const toggleNotification = useSettingsStore((s) => s.toggleNotification);
  const patchNotifications = useSettingsStore((s) => s.patchNotifications);
  return { notifications, toggleNotification, patchNotifications };
}
