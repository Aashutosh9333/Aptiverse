"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
import { useSettingsStore } from "../store/settings-ui.store";
import { ConnectedAccountCard } from "./ConnectedAccountCard";
export function ConnectedAccounts() {
  const { connected } = useConnectedAccounts();
  return (
    <SettingsSection title="Connected Accounts" desc="OAuth sign-in providers. Aptiverse requests minimum permissions (GitHub: read:user).">
      <SettingsCard><ul className="divide-y divide-border">
        {connected.map((a) => <ConnectedAccountCard key={a.id} account={a} />)}
      </ul></SettingsCard>
    </SettingsSection>
  );
}
export function ConnectedSummaryCard() {
  const { connected } = useConnectedAccounts();
  const requestSection = useSettingsStore((s) => s.requestSection);
  return (
    <SettingsCard title="Connected Accounts">
      <dl className="space-y-2 text-sm">
        {connected.map((a) => (
          <div key={a.id} className="flex justify-between gap-2">
            <dt className="text-ink">{a.provider}</dt>
            <dd className={a.connected ? "font-medium text-success-strong" : "text-muted"}>
              {a.connected ? "Connected" : "Not connected"}</dd>
          </div>
        ))}
      </dl>
      <button onClick={() => requestSection("connected")}
        className="mt-4 w-full rounded-[10px] border border-border px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
        Manage Connected Accounts</button>
    </SettingsCard>
  );
}
