"use client";
import { ArrowLeft } from "lucide-react";
import { Card } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { ComparisonPaperSelector } from "./ComparisonPaperSelector";
import { ComparisonTable } from "./ComparisonTable";
export function PaperComparison() {
  const papers = useResearchStore((s) => s.papers);
  const compareIds = useResearchStore((s) => s.compareIds);
  const setView = useResearchStore((s) => s.setView);
  const selected = compareIds.map((id) => papers.find((p) => p.id === id)).filter((p) => p !== undefined);
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setView("library")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden className="h-4 w-4" />Back to library
      </button>
      <Card className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-ink">Compare Papers</h2>
        <ComparisonPaperSelector />
      </Card>
      <ComparisonTable papers={selected} />
    </div>
  );
}
