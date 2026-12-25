"use client";
import { SettingsSection } from "../components/SettingsSection";
import { NotificationDigestSettings } from "./NotificationDigestSettings";
import { NotificationPreferenceMatrix } from "./NotificationPreferenceMatrix";
import { QuietHoursSettings } from "./QuietHoursSettings";
export function NotificationSettings() {
  return (
    <SettingsSection title="Notifications" desc="Control what Aptiverse notifies you about, and where.">
      <NotificationPreferenceMatrix />
      <NotificationDigestSettings />
      <QuietHoursSettings />
    </SettingsSection>
  );
}
