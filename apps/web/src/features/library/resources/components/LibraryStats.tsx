import { libraryStats } from "../data/resources.mock";

export function LibraryStats() {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {libraryStats.map(({ icon: Icon, value, label, sub }) => (
        <article key={label} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pill text-primary-strong"><Icon size={20} /></span>
          <div>
            <p className="font-display text-2xl font-bold leading-none">{value}</p>
            <p className="mt-1 text-sm font-medium">{label}</p>
            <p className="text-xs text-muted">{sub}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
