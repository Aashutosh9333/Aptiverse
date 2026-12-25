"use client";
import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Card, SampleBadge } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { ResearchGraphControls } from "./ResearchGraphControls";
import { ResearchGraphFilters } from "./ResearchGraphFilters";
import { ResearchGraphNode } from "./ResearchGraphNode";

export function ResearchGraph() {
  const papers = useResearchStore((s) => s.papers);
  const selectedPaperId = useResearchStore((s) => s.selectedPaperId);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const setView = useResearchStore((s) => s.setView);
  const [field, setField] = useState("all");
  const [zoom, setZoom] = useState(1);
  const nodes = useMemo(() => papers.filter((p) => !p.archived && (field === "all" || p.field === field)), [papers, field]);
  const W = 860, H = 480, cx = W / 2, cy = H / 2;
  const pos = new Map(nodes.map((p, i) => {
    const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
    const rx = W / 2 - 130, ry = H / 2 - 70;
    return [p.id, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) }] as const;
  }));
  const edges = nodes.flatMap((p) => p.references.filter((r) => pos.has(r)).map((r) => ({ from: p.id, to: r })));
  const selected = papers.find((p) => p.id === selectedPaperId);
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setView("library")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden className="h-4 w-4" />Back to library
      </button>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold text-ink">Research Graph</h2>
          <SampleBadge>Sample citation edges</SampleBadge>
          <span className="ml-auto"><ResearchGraphControls zoom={zoom} onZoom={setZoom} onReset={() => { setZoom(1); setField("all"); }} /></span>
        </div>
        <ResearchGraphFilters field={field} onChange={setField} />
        <div className="overflow-x-auto rounded-2xl border border-border bg-canvas">
          <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[640px] w-full" role="img"
            aria-label={`Citation graph with ${nodes.length} papers and ${edges.length} reference edges`}>
            <g transform={`translate(${cx} ${cy}) scale(${zoom}) translate(${-cx} ${-cy})`}>
              {edges.map((e, i) => {
                const a = pos.get(e.from); const b = pos.get(e.to);
                if (!a || !b) return null;
                return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-border" strokeWidth={1.5} />;
              })}
              {nodes.map((p) => {
                const at = pos.get(p.id);
                if (!at) return null;
                return <ResearchGraphNode key={p.id} x={at.x} y={at.y} label={p.title}
                  selected={selectedPaperId === p.id} onSelect={() => selectPaper(p.id)} />;
              })}
            </g>
          </svg>
        </div>
        <p className="text-sm text-muted">
          {selected ? <>Selected: <strong className="text-ink">{selected.title}</strong> ({selected.year}). Its details are in the Paper Details panel.</>
            : "Select a node to inspect that paper."}
          {" "}Edges are sample citation relationships; verified citation data arrives with the research backend.
        </p>
      </Card>
    </div>
  );
}
