"use client";
import { SettingsCard } from "../components/SettingsCard";
import { NOTIFICATION_CATEGORIES } from "../data/settings.config";
import { useNotificationPreferences } from "../hooks/useNotificationPreferences";
import { NotificationChannelControl } from "./NotificationChannelControl";
import { useSettingsStore } from "../store/settings-ui.store";
export function NotificationPreferenceMatrix() {
  const { notifications, toggleNotification } = useNotificationPreferences();
  const channelsState = useSettingsStore((s) => s.notificationChannels);
  const channels = [["inApp", "In-app"], ["email", "Email"], ["push", "Push"]] as const;
  return (
    <SettingsCard title="Notification Categories" desc="Choose how each category reaches you.">
      {Object.entries(channelsState).filter(([, v]) => !v.available && v.reason).map(([k, v]) => (
        <p key={k} className="mb-2 rounded-xl bg-pill p-3 text-sm text-muted">{v.reason}</p>
      ))}
      <p className="mb-2 text-xs text-muted">Security notifications are essential: in-app and email cannot be turned off.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead><tr className="border-b border-border text-left text-muted">
            <th className="py-2 pr-3 font-medium">Category</th>
            {channels.map(([, label]) => <th key={label} className="py-2 text-center font-medium">{label}</th>)}
          </tr></thead>
          <tbody>
            {NOTIFICATION_CATEGORIES.map((cat) => (
              <tr key={cat.id} className="border-b border-border last:border-0">
                <td className="py-3 pr-3"><p className="font-medium text-ink">{cat.label}</p>
                  <p className="text-xs text-muted">{cat.detail}</p></td>
                {channels.map(([key, label]) => (
                  <td key={key} className="py-3">
                    <NotificationChannelControl label={`${cat.label} via ${label}`}
                      checked={Boolean(notifications.matrix[cat.id]?.[key])}
                      disabled={!channelsState[key]?.available || (cat.id === "security" && key !== "push")}
                      onChange={() => toggleNotification(cat.id, key)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SettingsCard>
  );
}
