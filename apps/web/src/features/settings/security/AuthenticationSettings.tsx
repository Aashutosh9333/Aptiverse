"use client";
import { SettingsSection } from "../components/SettingsSection";
import { AuthenticationMethods } from "./AuthenticationMethods";
import { PasskeyManagement } from "./PasskeyManagement";
import { SecurityRecommendations } from "./SecurityRecommendations";
import { TwoFactorSettings } from "./TwoFactorSettings";
export function AuthenticationSettings() {
  return (
    <SettingsSection title="Password & Authentication" desc="Manage how you sign in and protect your account.">
      <SecurityRecommendations />
      <AuthenticationMethods />
      <TwoFactorSettings />
      <PasskeyManagement />
    </SettingsSection>
  );
}
