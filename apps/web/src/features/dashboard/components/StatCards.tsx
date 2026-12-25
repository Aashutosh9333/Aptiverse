import { stats } from "../data/dashboard.mock";
export function StatCards() {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <article key={s.label} className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted">{s.label}</p>
                  <span className={`grid h-9 w-9 place-items-center rounded-lg ${s.tone}`}><s.icon size={18} /></span>
                </div>
                <p className="mt-2 font-display text-3xl font-bold">{s.value}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{s.sub}</span>
                  <span className="rounded-full bg-pill px-2 py-0.5 font-semibold text-primary-strong">{s.chip}</span>
                </div>
              </article>
            ))}
          </div>
  );
}
