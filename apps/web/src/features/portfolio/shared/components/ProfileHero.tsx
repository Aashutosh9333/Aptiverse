import type { PortfolioProfile } from "../types/portfolio.types";

export function ProfileHero({ profile, onContact, onResume }: {
  profile: PortfolioProfile; onContact: () => void; onResume: () => void;
}) {
  return (
    <section>
      <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success-strong">● {profile.availability}</span>
      <h1 className="mt-3 font-display text-4xl font-bold">{profile.name}</h1>
      <p className="mt-1 text-lg font-medium">{profile.headline}</p>
      <p className="mt-2 max-w-2xl text-muted">{profile.summary}</p>
      <p className="mt-2 text-sm text-muted">📍 {profile.location} · {profile.focus.join(" · ")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={onContact} className="rounded-[10px] bg-primary-filled px-5 py-2.5 font-semibold text-white">Contact Me</button>
        <button onClick={onResume} className="rounded-[10px] border border-border bg-surface px-5 py-2.5 font-semibold">View Resume</button>
        {profile.links.map((l) => (
          <a
            key={`${l.label}-${l.href}`}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold"
          >
            {l.label}
          </a>
        ))}
      </div>
    </section>
  );
}
