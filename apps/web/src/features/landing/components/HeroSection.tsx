import Link from "next/link";
import { ArrowRight, CheckCircle2, Flame } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_0%,var(--pill),transparent),radial-gradient(40%_40%_at_10%_20%,var(--success-soft),transparent)] opacity-70" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-pill px-3 py-1 text-xs font-semibold text-primary-strong">Free learning · Real projects · Verified proof</p>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Learn Free. Build Together. <span className="text-primary">Prove Your Skills.</span> Grow Your Career.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            From your first line of code to your next career opportunity — learn, build, collaborate and grow in one connected technology ecosystem. Start as a guest, no registration needed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/learn" className="inline-flex items-center gap-2 rounded-[10px] bg-primary-filled px-6 py-3 font-semibold text-white hover:bg-primary-strong">
              Start learning free <ArrowRight size={18} />
            </Link>
            <Link href="/learn" className="inline-flex items-center gap-2 rounded-[10px] border border-border bg-surface px-6 py-3 font-semibold hover:border-primary">
              Explore paths
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {["Free learning resources", "Real-world projects", "Community-powered growth"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 size={16} className="text-success" />{t}</li>
            ))}
          </ul>
        </div>
        <DashboardPreview />
      </div>
    </section>
  );
}

function DashboardPreview() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xl shadow-primary/5">
      <div className="flex items-center justify-between">
        <p className="font-display font-bold">Welcome back, Alex</p>
        <span className="rounded-full bg-pill px-2.5 py-1 text-[11px] font-semibold text-primary-strong">Sample preview</span>
      </div>
      <div className="mt-5 rounded-xl border border-border bg-surface-subtle p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Continue learning</p>
        <p className="mt-1 font-display font-bold">JavaScript · Closures</p>
        <div className="mt-3 h-2 rounded-full bg-border"><div className="h-2 w-[62%] rounded-full bg-success" /></div>
        <p className="mt-2 text-xs text-muted">62% mastery · 6 of 10 lessons</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-border p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Flame size={14} className="text-warning" /> Streak</p>
          <p className="mt-1 font-display text-2xl font-bold">12 days</p>
        </div>
        <div className="rounded-xl border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Weekly activity</p>
          <div className="mt-3 flex h-10 items-end gap-1.5">
            {[35, 55, 40, 70, 60, 90, 75].map((h, i) => (
              <div key={i} style={{ height: `${h}%` }} className={`w-full rounded-sm ${i % 3 === 0 ? "bg-success" : i % 3 === 1 ? "bg-primary" : "bg-warning"}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-dashed border-success bg-success-soft p-4 text-sm">
        <span className="font-semibold text-success-strong">Verified evidence</span>
        <span className="text-muted"> · JavaScript filter contribution, reviewed and merged.</span>
      </div>
    </div>
  );
}
