import { ArrowRight } from "lucide-react";
import { curatedCollections } from "../data/resources.mock";

export function CuratedCollections() {
  return (
    <section className="mt-9">
      <h3 className="font-display text-lg font-bold">Curated Collections</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {curatedCollections.map(({ title, tags, count }) => (
          <article key={title} className="rounded-2xl border border-border bg-surface p-5">
            <h4 className="font-display font-bold">{title}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{tags}</p>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
              <span className="text-sm font-semibold">{count}</span>
              <button className="flex items-center gap-1 text-sm font-semibold text-primary">Explore <ArrowRight size={15} /></button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
