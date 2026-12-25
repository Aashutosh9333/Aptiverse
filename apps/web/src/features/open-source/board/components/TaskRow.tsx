import Link from "next/link";
import { levelTone, type Task } from "../data/tasks.mock";

export function TaskRow({ t }: { t: Task }) {
  return (
    <article className="flex flex-wrap items-center gap-4 border-b border-border p-5 last:border-b-0 hover:bg-canvas/60">
      <div className="min-w-0 flex-1 sm:min-w-64">
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-mono">{t.repo}</span>·<span>{t.id}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${t.source === "Aptiverse Task" ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted"}`}>{t.source}</span>
        </p>
        <h3 className="mt-1.5 font-display font-bold">{t.title}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${levelTone(t.level)}`}>{t.level}</span>
          <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{t.kind}</span>
          {t.tags.map((tag) => <span key={tag} className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{tag}</span>)}
        </div>
      </div>
      <div className="text-right">
        <p className="text-xs font-semibold text-success-strong">{t.source === "Aptiverse Task" ? "Available" : "Open"}</p>
        <p className="text-xs text-muted">{t.hours}</p>
      </div>
      <Link href={`/tasks/${t.id.toLowerCase()}`}
        className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:border-primary">
        {t.source === "Aptiverse Task" ? "View Task" : "View Opportunity"}
      </Link>
    </article>
  );
}
