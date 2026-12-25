"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
export function ActivityPrivacy() {
  const { privacy, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Activity & Contact Details">
      <div className="divide-y divide-border">
        <SettingsToggleRow label="Show learning activity" desc="Streak and recent lessons on your profile."
          checked={privacy.activityVisible} onChange={(v) => patch("privacy", { activityVisible: v })} />
        <SettingsToggleRow label="Show location" checked={privacy.locationVisible}
          onChange={(v) => patch("privacy", { locationVisible: v })} />
        <SettingsToggleRow label="Show email address" desc="Off by default; employers contact you through Inbox."
          checked={privacy.emailVisible} onChange={(v) => patch("privacy", { emailVisible: v })} />
        <SettingsToggleRow label="Allow contact" desc="Let members contact you about your portfolio."
          checked={privacy.allowContact} onChange={(v) => patch("privacy", { allowContact: v })} />
        <SettingsToggleRow label="Appear in search" desc="Turning this off removes you from member search and sitemaps."
          checked={privacy.searchDiscoverable} onChange={(v) => patch("privacy", { searchDiscoverable: v })} />
      </div>
    </SettingsCard>
  );
}
