import type { PortfolioProfile } from "../../shared/types/portfolio.types";
import { ProfileHero } from "../../shared/components/ProfileHero";

export function DeveloperProfileHero({ profile, handle, onContact, onResume }: {
  profile: PortfolioProfile; handle: string; onContact: () => void; onResume: () => void;
}) {
  const rows: [string, string][] = [
    ["Current focus", profile.currentFocus],
    ["Preferred stack", profile.preferredStack],
    ["Availability", profile.availability],
    ["Member since", profile.memberSince],
  ];
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
      <ProfileHero profile={profile} onContact={onContact} onResume={onResume} />
      <aside className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pill font-display text-lg font-bold text-primary-strong">{profile.initials}</span>
          <div><p className="font-display font-bold">{profile.name}</p><p className="text-sm text-muted">@{handle}</p></div>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className={`font-medium ${k === "Availability" ? "text-success-strong" : ""}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
