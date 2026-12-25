"use client";
import { Folder, Plus } from "lucide-react";
import { yourCollections } from "../data/resources.mock";

export function YourCollections({ onOpenCollections }: { onOpenCollections: () => void }) {
  return (
    <section className="mt-10">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Your Collections</h3>
          <p className="text-sm text-muted">Keep useful resources organized around your learning goals.</p>
        </div>
        <button className="flex shrink-0 items-center gap-1 rounded-[10px] border border-border bg-surface px-3.5 py-2 text-sm font-semibold"><Plus size={15} />New Collection</button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {yourCollections.map(({ title, count, tone }) => (
          <button key={title} onClick={onOpenCollections} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left hover:border-primary/50">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Folder size={19} /></span>
            <span><b className="block text-sm">{title}</b><span className="text-xs text-muted">{count}</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}
