"use client";
import { Badge, Btn, SettingsCard } from "../components/SettingsCard";
import { useAuthenticationMethods } from "../hooks/useAuthenticationMethods";
import { useSettingsStore } from "../store/settings-ui.store";
const TONE = { complete: "cyan", connected: "cyan", "not-enabled": "pill", "not-generated": "muted", "not-connected": "muted" } as const;
export function AuthenticationMethods() {
  const { methods } = useAuthenticationMethods();
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const actionFor = (id: string) => {
    if (id === "email") return <Btn onClick={() => requireReauth("changePassword")}>Password</Btn>;
    if (id === "passkey") return <Btn disabled>Unavailable</Btn>;
    if (id === "totp") return <Btn onClick={() => requireReauth("twoFactor")}>Set Up</Btn>;
    if (id === "recovery") return <Btn onClick={() => requireReauth("recovery")}>Generate</Btn>;
    if (id === "google" || id === "github") return <Btn onClick={() => requestSection("connected")}>Manage</Btn>;
    return null;
  };
  return (
    <SettingsCard title="Authentication Methods" desc="Sign-in methods follow your Better Auth account. Sensitive changes require recent authentication.">
      <ul className="divide-y divide-border">
        {methods.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p className="text-sm font-medium text-ink">{m.label}</p><p className="text-sm text-muted">{m.detail}</p></div>
            <div className="flex items-center gap-2"><Badge tone={TONE[m.status]}>{m.status.replace("-", " ")}</Badge>{actionFor(m.id)}</div>
          </li>
        ))}
      </ul>
    </SettingsCard>
  );
}
