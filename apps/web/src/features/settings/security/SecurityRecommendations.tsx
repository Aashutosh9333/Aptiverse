"use client";
import { ShieldCheck } from "lucide-react";
import { Btn, SettingsCard } from "../components/SettingsCard";
import { useAuthenticationMethods } from "../hooks/useAuthenticationMethods";
import { useSettingsStore } from "../store/settings-ui.store";
export function SecurityRecommendations() {
  const { recommendations } = useAuthenticationMethods();
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const act = (target: string) => {
    if (target === "sessions") requestSection("sessions");
    else if (target === "account") requestSection("account");
    else requireReauth(target as "twoFactor" | "changePassword");
  };
  return (
    <SettingsCard title="Security Recommendations" desc="Concrete next steps for this account — no arbitrary security score.">
      {recommendations.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-success-strong"><ShieldCheck size={16} /> All recommended protections are in place.</p>
      ) : (
        <ul className="space-y-3">
          {recommendations.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-pill p-3">
              <div><p className="text-sm font-semibold text-ink">{r.title}</p><p className="text-sm text-muted">{r.detail}</p></div>
              <Btn variant="soft" onClick={() => act(r.target)}>{r.actionLabel}</Btn>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
