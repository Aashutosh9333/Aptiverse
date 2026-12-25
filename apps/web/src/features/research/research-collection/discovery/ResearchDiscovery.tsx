"use client";
import { Info } from "lucide-react";
import { useResearchDiscovery } from "../../hooks/useResearchDiscovery";
import { DiscoveryFilters } from "./DiscoveryFilters";
import { DiscoveryResults } from "./DiscoveryResults";
import { DiscoverySearch } from "./DiscoverySearch";
export function ResearchDiscovery() {
  const { query, setQuery, field, setField, results, savedIds, providers } = useResearchDiscovery();
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-pill/50 p-4">
        <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm text-ink">
          Literature providers ({providers.join(", ")}) are <strong>not connected yet</strong> — results below are a
          labelled sample. Saving stores canonical metadata + source link only; PDFs stay with the publisher.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-surface p-3">
        <DiscoverySearch query={query} onChange={setQuery} />
        <DiscoveryFilters field={field} onChange={setField} />
      </div>
      <p className="text-xs text-muted">{results.length} sample result{results.length === 1 ? "" : "s"}</p>
      <DiscoveryResults results={results} savedIds={savedIds} />
    </div>
  );
}
