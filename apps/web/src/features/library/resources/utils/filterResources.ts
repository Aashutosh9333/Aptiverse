import type { Resource } from "../types/resource.types";

export type ResourceFilterState = {
  query: string;
  finderQuery: string;
  chip: string;
  typeFilter: string;
  tab: string;
  saved: Set<string>;
};

/** P07 catalogue filtering: search text, topic chip, resource type and tab. */
export function filterResources(resources: Resource[], f: ResourceFilterState): Resource[] {
  return resources.filter((r) => {
    const q = (f.query || f.finderQuery).trim().toLowerCase();
    const matchQ = !q || `${r.title} ${r.source} ${r.desc} ${r.tags.join(" ")}`.toLowerCase().includes(q);
    const matchChip = f.chip === "All Topics" || r.tags.some((t) => t.toLowerCase().includes(f.chip.toLowerCase())) || r.title.toLowerCase().includes(f.chip.toLowerCase());
    const matchType = f.typeFilter === "All Resources" || r.type.toLowerCase().includes(f.typeFilter.replace(/s$/, "").toLowerCase().split(" ").pop() ?? "");
    const matchTab = f.tab === "Discover" || f.tab === "My Collections" ? true : f.tab === "Saved Resources" || f.tab === "Reading List" ? f.saved.has(r.title) : false;
    return matchQ && matchChip && matchType && matchTab;
  });
}
