"use client";
import { recommended } from "../data/resources.mock";
import type { Resource } from "../types/resource.types";
import { ResourceCard } from "./ResourceCard";

export function RecommendedResources({ grid, saved, onToggleSaved, onPreview }: {
  grid: boolean;
  saved: Set<string>;
  onToggleSaved: (title: string) => void;
  onPreview: (r: Resource) => void;
}) {
  return (
    <section className="mt-7">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Recommended for Your Learning Path</h3>
          <p className="text-sm text-muted">Resources related to your current Full-Stack PERN Developer roadmap.</p>
        </div>
        <button className="shrink-0 text-sm font-semibold text-primary">View All</button>
      </div>
      <div className={`mt-4 ${grid ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}`}>
        {recommended.map((r) => <ResourceCard key={r.title} r={r} grid={grid} saved={saved.has(r.title)} onToggleSaved={onToggleSaved} onPreview={onPreview} />)}
      </div>
    </section>
  );
}
