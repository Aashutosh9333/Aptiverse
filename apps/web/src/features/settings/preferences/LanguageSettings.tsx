"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { TIMEZONES } from "../data/settings.config";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function LanguageSettings() {
  const timezone = useSettingsStore((s) => s.profile.timezone);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const setTimezone = async (tz: string) => {
    try {
      await settingsApi.patchCategory("localization", { timezone: tz });
      await refresh();
    } catch (e) { setToast(e instanceof Error ? e.message : "Could not save timezone."); }
  };
  return (
    <SettingsCard title="Language & Timezone" desc="English is the only interface language available today; more languages will appear here when they ship.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Interface language">
          <Select value="English" disabled><option>English</option></Select></Field>
        <Field label="Timezone">
          <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
            {!TIMEZONES.includes(timezone) ? <option value={timezone}>{timezone}</option> : null}
          </Select></Field>
      </div>
      <p className="mt-3 text-sm text-muted">Times are stored in UTC and shown in your timezone.</p>
    </SettingsCard>
  );
}
