"use client";
import Link from "next/link";
import { Btn, SettingsCard } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
export function ProfessionalProfileCard() {
  const requestSection = useSettingsStore((s) => s.requestSection);
  const summary = useSettingsStore((s) => s.summary);
  const stats = [
    ["Portfolio username", summary.handle ?? "Not set"],
    ["Portfolio visibility", summary.portfolioVisibility],
  ];
  return (
    <SettingsCard title="Professional Profile" desc="Manage the professional information displayed in your Aptiverse portfolio.">
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-pill p-4">
        {stats.map(([k, v]) => (
          <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-display font-bold text-ink">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/portfolio"><Btn>Edit Portfolio</Btn></Link>
        {summary.handle ? <Link href={`/p/${summary.handle}`}><Btn>View Public Portfolio</Btn></Link> : null}
        <Btn className="border-0" onClick={() => requestSection("privacy")}>Manage Visibility</Btn>
      </div>
    </SettingsCard>
  );
}
