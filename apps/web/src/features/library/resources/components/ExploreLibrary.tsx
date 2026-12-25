"use client";
import type { Resource } from "../types/resource.types";
import { ResourceCard } from "./ResourceCard";

export function ExploreLibrary({ filtered, grid, saved, onToggleSaved, onPreview, onClearFilters }: {
  filtered: Resource[];
  grid: boolean;
  saved: Set<string>;
  onToggleSaved: (title: string) => void;
  onPreview: (r: Resource) => void;
  onClearFilters: () => void;
}) {
  return (
    <section className="mt-9">
      <h3 className="font-display text-lg font-bold">Explore the Library</h3>
      <p className="text-sm text-muted">Discover useful resources for your next learning goal.</p>
      {filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display font-bold">No resources match</p>
          <p className="mt-1 text-sm text-muted">Try another search, topic or resource type.</p>
          <button onClick={onClearFilters}
            className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Clear filters</button>
        </div>
      ) : (
        <div className={`mt-4 ${grid ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}`}>
          {filtered.map((r) => <ResourceCard key={r.title} r={r} grid={grid} saved={saved.has(r.title)} onToggleSaved={onToggleSaved} onPreview={onPreview} />)}
        </div>
      )}
    </section>
  );
}
