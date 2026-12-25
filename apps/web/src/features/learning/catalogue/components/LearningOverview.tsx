import { stats } from "../data/catalogue.mock";
export function LearningOverview() {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <article key={s.label} className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted">{s.label}</p>
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-pill text-primary-strong"><s.icon size={18} /></span>
                </div>
                <p className="mt-2 font-display text-3xl font-bold">{s.value}</p>
                <p className="mt-1 text-xs text-muted">{s.sub}</p>
              </article>
            ))}
          </div>
  );
}
