import { ArrowRight, ChevronRight } from "lucide-react";
import { recommendedProjects } from "../data/board.data";

export function RecommendedProjects() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Recommended Projects</h2>
      <div className="mt-3 divide-y divide-border">
        {recommendedProjects.map(({ title, count }) => (
          <button key={title} className="flex w-full items-center justify-between gap-2 py-3 text-left">
            <span><b className="block text-sm">{title}</b><span className="text-xs text-muted">{count}</span></span>
            <ChevronRight size={16} className="shrink-0 text-muted" />
          </button>
        ))}
      </div>
      <button className="mt-2 flex items-center gap-1 text-sm font-semibold text-primary">Explore All Projects <ArrowRight size={15} /></button>
    </section>
  );
}
