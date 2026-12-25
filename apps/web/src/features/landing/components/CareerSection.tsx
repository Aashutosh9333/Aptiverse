import Link from "next/link";
import { SectionHeading } from "./SectionHeading";

export function CareerSection() {
  return (
    <section className="border-y border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <SectionHeading kicker="Prove your skills" title="Your skills deserve more than a résumé."
          sub="Every completed project, merged pull request, and peer-reviewed submission builds a verified engineering profile employers can trust." />
        <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-canvas p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-primary-filled to-accent-purple font-display text-xl font-bold text-white">A</span>
            <div>
              <p className="font-display text-lg font-bold">Alex Morgan <span className="ml-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-bold text-muted">SAMPLE PROFILE</span></p>
              <p className="text-sm text-muted">Full-Stack Developer · Verified Aptiverse Profile</p>
            </div>
            <Link href="/career" className="ml-auto rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">Explore career tools</Link>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 text-center">
            {[["12", "Projects"], ["38", "Pull requests"], ["24", "Reviews"]].map(([n, l]) => (
              <div key={l} className="rounded-xl border border-border bg-surface p-4">
                <p className="font-display text-2xl font-bold">{n}</p><p className="text-xs text-muted">{l} · sample</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["JavaScript", "React", "TypeScript", "PostgreSQL", "Node.js"].map((s) => (
              <span key={s} className="rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success-strong">✓ {s}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
