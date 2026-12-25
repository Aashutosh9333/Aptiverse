"use client";
import { useEffect, useState } from "react";
import { Btn, Field, Input, SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useNotificationPreferences } from "../hooks/useNotificationPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
import { quietHoursSchema } from "../validation/preferences.schema";
export function QuietHoursSettings() {
  const { notifications, patchNotifications } = useNotificationPreferences();
  const setToast = useSettingsStore((s) => s.setToast);
  const [start, setStart] = useState(notifications.quietStart);
  const [end, setEnd] = useState(notifications.quietEnd);
  const schedulerAvailable = useSettingsStore((s) => s.schedulerAvailable);
  useEffect(() => { setStart(notifications.quietStart); setEnd(notifications.quietEnd); },
    [notifications.quietStart, notifications.quietEnd]);
  const [error, setError] = useState("");
  const save = () => {
    const parsed = quietHoursSchema.safeParse({ quietStart: start, quietEnd: end });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setError(""); patchNotifications(parsed.data); setToast("Quiet hours saved.");
  };
  return (
    <SettingsCard title="Quiet Hours" desc="Pause non-essential notifications during these hours (your timezone).">
      {!schedulerAvailable ? <p className="mb-3 rounded-xl bg-pill p-3 text-sm text-muted">Quiet hours are saved, but scheduled delivery is not running on this deployment yet. Essential security notices always arrive.</p> : null}
      <SettingsToggleRow label="Enable quiet hours" checked={notifications.quietEnabled}
        onChange={(v) => patchNotifications({ quietEnabled: v })} />
      <div className="mt-2 grid gap-4 sm:grid-cols-2">
        <Field label="From"><Input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="Until"><Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
      </div>
      {error ? <p className="mt-2 text-xs text-error-strong">{error}</p> : null}
      <Btn variant="soft" className="mt-4" onClick={save}>Save Quiet Hours</Btn>
    </SettingsCard>
  );
}
