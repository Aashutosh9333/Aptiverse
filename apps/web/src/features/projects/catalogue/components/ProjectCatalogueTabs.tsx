"use client";
import { CATALOGUE_TABS } from "../data/catalogue.constants";
import type { CatalogueCounts, CatalogueTabKey } from "../types/projects.types";

interface Props {
  tab: CatalogueTabKey;
  counts: CatalogueCounts | null;
  onTabChange: (tab: CatalogueTabKey) => void;
}

export function ProjectCatalogueTabs({ tab, counts, onTabChange }: Props) {
  const countFor = (key: CatalogueTabKey): number | null => {
    if (!counts) return null;
    if (key === "all") return counts.all;
    if (key === "mine") return counts.mine;
    if (key === "saved") return counts.saved;
    if (key === "completed") return counts.completed;
    return null;
  };
  return (
    <div className="mt-3 flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Project categories">
      {CATALOGUE_TABS.map((t) => {
        const count = countFor(t.key);
        return (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => onTabChange(t.key)}
            className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t.key ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>
            {t.label}{count !== null ? ` (${count})` : ""}
          </button>
        );
      })}
    </div>
  );
}
