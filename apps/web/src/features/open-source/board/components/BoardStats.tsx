import { boardStats } from "../data/board.data";

export function BoardStats() {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {boardStats.map(({ icon: Icon, label, value, sub }) => (
        <article key={label} className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-start justify-between">
            <p className="text-sm font-medium text-muted">{label}</p>
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-pill text-primary-strong"><Icon size={17} /></span>
          </div>
          <p className="mt-1 font-display text-3xl font-bold">{value}</p>
          <p className="mt-1 text-xs text-muted">{sub}</p>
        </article>
      ))}
    </div>
  );
}
