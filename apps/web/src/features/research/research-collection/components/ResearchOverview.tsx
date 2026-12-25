"use client";
import { useResearchStore } from "../../store/research-ui.store";
import { ResearchMetrics } from "./ResearchMetrics";
export function ResearchOverview() {
  const setError = useResearchStore((s) => s.setError);
  const setLoading = useResearchStore((s) => s.setLoading);
  return (
    <div className="space-y-2">
      <ResearchMetrics />
      <p className="text-xs text-muted">
        Sample library: overview counts are the design totals; the list below shows a representative subset.
        Papers are stored as metadata + source link — full text belongs to its publisher.
        <button type="button" className="ml-2 font-medium text-primary hover:underline"
          onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 900); }}>Simulate loading</button>
        <button type="button" className="ml-2 font-medium text-primary hover:underline"
          onClick={() => setError("Simulated research service error (demo state).")}>Simulate error</button>
      </p>
    </div>
  );
}
