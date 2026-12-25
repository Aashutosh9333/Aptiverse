import { Clock, Sparkles } from "lucide-react";
import Link from "next/link";
import { levelTone, type Task } from "../data/tasks.mock";

function RecommendedTaskCard({ t }: { t: Task }) {
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-5">
      <p className="flex items-center justify-between gap-2 text-xs text-muted">
        <span className="font-mono">{t.repo}</span>
        <span className="rounded-full bg-pill px-2 py-0.5 text-[11px] font-bold text-primary-strong">Aptiverse Task</span>
      </p>
      <h3 className="mt-2 font-display text-[17px] font-bold leading-snug">{t.title}</h3>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${levelTone(t.level)}`}>{t.level}</span>
        {t.tags.map((tag) => <span key={tag} className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted">{tag}</span>)}
      </div>
      <p className="mt-3 flex flex-1 items-start gap-1.5 text-sm text-accent-purple"><Sparkles size={15} className="mt-0.5 shrink-0" />{t.match}</p>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
        <span className="flex items-center gap-1.5 text-sm text-muted"><Clock size={15} />{t.hours}</span>
        <Link href={`/tasks/${t.id.toLowerCase()}`} className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold hover:border-primary">View Task</Link>
      </div>
    </article>
  );
}

export function RecommendedTasks({ recommended }: { recommended: Task[] }) {
  return (
    <section className="mt-7">
      <h2 className="font-display text-lg font-bold">Recommended for You</h2>
      <p className="text-sm text-muted">Opportunities matching your current learning path and technical skills.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {recommended.map((t) => <RecommendedTaskCard key={t.id} t={t} />)}
      </div>
    </section>
  );
}
