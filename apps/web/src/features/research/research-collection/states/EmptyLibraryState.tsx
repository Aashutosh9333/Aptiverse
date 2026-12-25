"use client";
import { FileSearch } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function EmptyLibraryState({ message = "No papers match the current search and filters." }: { message?: string }) {
  const setQuery = useResearchStore((s) => s.setQuery);
  const setFilters = useResearchStore((s) => s.setFilters);
  const setSmartFilter = useResearchStore((s) => s.setSmartFilter);
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
      <FileSearch aria-hidden className="mx-auto h-10 w-10 text-muted" />
      <h3 className="mt-3 font-display text-lg font-bold text-ink">Nothing here yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{message}</p>
      <Btn variant="soft" className="mt-4" onClick={() => { setQuery(""); setFilters({ status: "all", tag: "all", pdfOnly: false }); setSmartFilter("all"); }}>
        Clear search &amp; filters
      </Btn>
    </div>
  );
}
