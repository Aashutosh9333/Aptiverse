"use client";
import { SettingsCard } from "../components/SettingsCard";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
import { FieldVisibilityControl } from "./FieldVisibilityControl";
export function ProfileVisibility() {
  const { privacy, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Profile Visibility" desc="Enforced server-side; private fields are never sent to other users.">
      <div className="divide-y divide-border">
        <FieldVisibilityControl label="Profile" value={privacy.profileVisibility}
          onChange={(v) => patch("privacy", { profileVisibility: v })} />
        <FieldVisibilityControl label="New evidence records" desc="Default visibility when evidence is issued."
          value={privacy.evidenceDefault} members onChange={(v) => patch("privacy", { evidenceDefault: v })} />
      </div>
    </SettingsCard>
  );
}
