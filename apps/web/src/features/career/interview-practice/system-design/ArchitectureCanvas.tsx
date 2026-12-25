"use client";
import { useInterviewStore } from "../store/interview-ui.store";
export interface DesignNode { id: number; kind: string; x: number; y: number }
export function ArchitectureCanvas({ nodes, onRemove }: { nodes: DesignNode[]; onRemove: (id: number) => void }) {
  const mode = useInterviewStore((s) => s.mode);
  const w = 720, h = Math.max(220, Math.ceil(nodes.length / 4) * 110 + 40);
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface-subtle/50">
      <svg viewBox={`0 0 ${w} ${h}`} className="min-w-[560px] w-full" role="img" aria-label="Architecture diagram">
        {nodes.slice(1).map((n, i) => {
          const prev = nodes[i];
          return <line key={`e-${n.id}`} x1={prev.x + 70} y1={prev.y + 24} x2={n.x} y2={n.y + 24} stroke="var(--primary)" strokeWidth="2" markerEnd="url(#arrow)" />;
        })}
        <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 Z" fill="var(--primary)" /></marker></defs>
        {nodes.map((n) => (
          <g key={n.id} onClick={() => onRemove(n.id)} className="cursor-pointer">
            <rect x={n.x} y={n.y} width="140" height="48" rx="12" fill="var(--surface)" stroke="var(--primary)" />
            <text x={n.x + 70} y={n.y + 29} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">{n.kind}</text>
          </g>
        ))}
        {nodes.length === 0 ? <text x={w / 2} y={h / 2} textAnchor="middle" fontSize="14" fill="var(--muted)">Add components from the toolbar to sketch your architecture.</text> : null}
      </svg>
      <p className="px-4 pb-3 text-xs text-muted">{mode === "live" ? "Components connect left-to-right in the order added. Click a component to remove it. The canvas is a sketch aid — describe the architecture in your design notes so it is saved." : "Components connect left-to-right in the order added. Click a component to remove it. Demo canvas — not a full diagram editor."}</p>
    </div>
  );
}
