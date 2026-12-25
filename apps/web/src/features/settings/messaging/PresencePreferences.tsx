"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
export function PresencePreferences() {
  const { messaging, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Presence">
      <Field label="Show when you are online to">
        <Select value={messaging.presence} onChange={(e) => patch("messaging", { presence: e.target.value as "everyone" | "connections" | "nobody" })}>
          <option value="everyone">Everyone</option><option value="connections">Connections</option><option value="nobody">Nobody</option>
        </Select></Field>
    </SettingsCard>
  );
}
