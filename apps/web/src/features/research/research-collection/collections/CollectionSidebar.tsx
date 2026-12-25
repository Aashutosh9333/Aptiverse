"use client";
import { Plus } from "lucide-react";
import { researchTags } from "../../data/research.mock";
import { ResearchTag } from "../../shared/components/ResearchTag";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionTree } from "./CollectionTree";
import { SmartLibraryFilters } from "./SmartLibraryFilters";
export function CollectionSidebar() {
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const setFilters = useResearchStore((s) => s.setFilters);
  const setSmartFilter = useResearchStore((s) => s.setSmartFilter);
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-[17px] font-bold text-ink">My Research Library</h2>
        <button type="button" aria-label="Create collection" onClick={() => setDrawer("create-collection")}
          className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><Plus aria-hidden className="h-4 w-4" /></button>
      </div>
      <div className="mt-3"><SmartLibraryFilters /></div>
      <h3 className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Personal Collections</h3>
      <div className="mt-2"><CollectionTree visibility="personal" /></div>
      <h3 className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Shared Collections</h3>
      <div className="mt-2"><CollectionTree visibility="shared" /></div>
      <h3 className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Research Tags</h3>
      <div className="mt-2 flex flex-wrap gap-1.5 px-3 pb-1">
        {researchTags.map((tag) => (
          <ResearchTag key={tag} tag={tag} onClick={(t) => { setSmartFilter("all"); setFilters({ tag: t }); }} />
        ))}
      </div>
    </div>
  );
}
