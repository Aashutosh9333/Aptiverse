"use client";
export function ResearchGraphNode({ x, y, label, selected, onSelect }: {
  x: number; y: number; label: string; selected: boolean; onSelect: () => void;
}) {
  return (
    <g onClick={onSelect} className="cursor-pointer" role="button" aria-label={label}>
      <circle cx={x} cy={y} r={selected ? 17 : 13}
        className={selected ? "fill-primary-filled" : "fill-pill stroke-primary"} strokeWidth={selected ? 0 : 1.5} />
      <text x={x} y={y + 32} textAnchor="middle" className="fill-ink text-[11px] font-medium">
        {label.length > 26 ? `${label.slice(0, 26)}…` : label}
      </text>
    </g>
  );
}
