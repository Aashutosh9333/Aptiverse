"use client";
import { SettingsSection } from "../components/SettingsSection";
import { ActivityPrivacy } from "./ActivityPrivacy";
import { PortfolioVisibility } from "./PortfolioVisibility";
import { ProfileVisibility } from "./ProfileVisibility";
import { RecruiterDiscoverySettings } from "./RecruiterDiscoverySettings";
export function PrivacySettings() {
  return (
    <SettingsSection title="Privacy & Visibility" desc="Control who can see your profile, portfolio and activity.">
      <ProfileVisibility />
      <PortfolioVisibility />
      <ActivityPrivacy />
      <RecruiterDiscoverySettings />
    </SettingsSection>
  );
}
