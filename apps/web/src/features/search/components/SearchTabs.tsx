"use client";
import type { SearchResultType } from "@aptiverse/types";
import { TYPE_TO_KIND, type SearchTab } from "../types/search.types";

const TABS: SearchTab[] = [
  "All",
  "Learning Paths",
  "Lessons",
  "Resources",
  "Contributions",
  "Projects",
  "Profiles",
  "Jobs",
  "Help",
  "My Notes",
];

export function SearchTabs({
  tab,
  onTab,
  facets,
}: {
  tab: SearchTab;
  onTab: (t: SearchTab) => void;
  facets?: Record<SearchResultType, number>;
}) {
  const countFor = (t: SearchTab): number | undefined => {
    if (!facets) return undefined;
    if (t === "All") return Object.values(facets).reduce((a, b) => a + b, 0);
    const type = (Object.keys(TYPE_TO_KIND) as SearchResultType[]).find(
      (k) => TYPE_TO_KIND[k] === t,
    );
    return type ? facets[type] : undefined;
  };
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Result types">
      {TABS.map((t) => {
        const count = countFor(t);
        return (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => onTab(t)}
            className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}
          >
            {t}
            {count !== undefined ? ` — ${count}` : ""}
          </button>
        );
      })}
    </div>
  );
}
