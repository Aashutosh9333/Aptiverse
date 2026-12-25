"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { IntegrationAccessSummary } from "./IntegrationAccessSummary";
export function AuthorizedIntegrations() {
  return (
    <SettingsSection title="Authorized Integrations" desc="Third-party tools you have granted access to your account.">
      <IntegrationAccessSummary />
      <SettingsCard>
        <p className="text-sm text-muted">No integrations authorized. Third-party integrations are not available on this deployment yet.</p>
      </SettingsCard>
    </SettingsSection>
  );
}
