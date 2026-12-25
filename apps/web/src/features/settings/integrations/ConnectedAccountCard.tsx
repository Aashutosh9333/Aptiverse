"use client";
import { Badge, Btn } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
import type { ConnectedAccount } from "../types/integration.types";
export function ConnectedAccountCard({ account }: { account: ConnectedAccount }) {
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const setToast = useSettingsStore((s) => s.setToast);
  const connect = async () => {
    if (!account.configured) {
      setToast(`${account.provider} sign-in is not configured on this deployment.`);
      return;
    }
    try {
      const result = await settingsApi.linkSocial(account.id as "google" | "github");
      if (result.url) window.location.href = result.url;
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not start connecting.");
    }
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-semibold text-ink">{account.provider}</p>
        <p className="text-sm text-muted">
          {account.connected ? "Connected" : account.configured ? "Not connected" : "Not available on this deployment"}
          {account.scopes.length ? ` · scopes: ${account.scopes.join(", ")}` : ""}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={account.connected ? "cyan" : "muted"}>{account.connected ? "Connected" : "Not connected"}</Badge>
        {account.connected
          ? <Btn onClick={() => requireReauth("disconnect", account.id)}>Disconnect</Btn>
          : <Btn variant="soft" onClick={connect} disabled={!account.configured}>Connect</Btn>}
      </div>
    </li>
  );
}
