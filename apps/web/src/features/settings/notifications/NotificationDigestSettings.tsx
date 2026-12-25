"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { useNotificationPreferences } from "../hooks/useNotificationPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
export function NotificationDigestSettings() {
  const { notifications, patchNotifications } = useNotificationPreferences();
  const schedulerAvailable = useSettingsStore((s) => s.schedulerAvailable);
  return (
    <SettingsCard title="Email Digest">
      {!schedulerAvailable ? <p className="mb-3 rounded-xl bg-pill p-3 text-sm text-muted">Digest preference is saved; digest sending is not running on this deployment yet.</p> : null}
      <Field label="Digest frequency">
        <Select value={notifications.digest} onChange={(e) => patchNotifications({ digest: e.target.value as "off" | "daily" | "weekly" })}>
          <option value="off">Off — send immediately</option>
          <option value="daily">Daily summary</option>
          <option value="weekly">Weekly summary</option>
        </Select></Field>
    </SettingsCard>
  );
}
