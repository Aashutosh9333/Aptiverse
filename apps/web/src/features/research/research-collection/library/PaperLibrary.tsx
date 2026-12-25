"use client";
import { GitCompareArrows, Network } from "lucide-react";
import { useResearchLibrary } from "../../hooks/useResearchLibrary";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { BulkPaperActions } from "./BulkPaperActions";
import { PaperFilters } from "./PaperFilters";
import { PaperGrid } from "./PaperGrid";
import { PaperList } from "./PaperList";
import { PaperSearch } from "./PaperSearch";
import { PaperSort } from "./PaperSort";
import { PaperViewSwitcher } from "./PaperViewSwitcher";
export function PaperLibrary() {
  const { visible } = useResearchLibrary();
  const listView = useResearchStore((s) => s.listView);
  const setView = useResearchStore((s) => s.setView);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-surface p-3">
        <PaperSearch />
        <PaperFilters />
        <PaperSort />
        <PaperViewSwitcher />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-muted">Showing {visible.length} sample papers</p>
        <span className="ml-auto flex gap-2">
          <Btn onClick={() => setView("compare")}><GitCompareArrows aria-hidden className="h-4 w-4" />Compare papers</Btn>
          <Btn onClick={() => setView("graph")}><Network aria-hidden className="h-4 w-4" />Research graph</Btn>
        </span>
      </div>
      <BulkPaperActions />
      {listView === "list" ? <PaperList papers={visible} /> : <PaperGrid papers={visible} />}
    </div>
  );
}
