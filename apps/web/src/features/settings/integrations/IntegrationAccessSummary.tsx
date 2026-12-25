"use client";
import { SettingsCard } from "../components/SettingsCard";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
export function IntegrationAccessSummary() {
  const { integrations, connected } = useConnectedAccounts();
  return (
    <SettingsCard title="Access Summary">
      <p className="text-sm text-muted">
        {connected.filter((c) => c.connected).length} connected account(s) · {integrations.length} authorized integration(s).
        Revoking access takes effect immediately and never deletes your Aptiverse data.
      </p>
    </SettingsCard>
  );
}
