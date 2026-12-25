import type { ArchitectureFact, ArchitectureLayer } from "../types/workspace.types";

export interface ArchitectureOverviewProps {
  layers: ArchitectureLayer[];
  facts: ArchitectureFact[];
  onViewArchitecture: () => void;
  onEditArchitecture: () => void;
}

export function ArchitectureOverview({
  layers, facts, onViewArchitecture, onEditArchitecture,
}: ArchitectureOverviewProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold">System Architecture</h2>
        <span className="flex gap-2">
          <button onClick={onViewArchitecture} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">View Architecture</button>
          <button onClick={onEditArchitecture} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">Edit Architecture</button>
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-center text-sm">
        {layers.map((layer, i, arr) => (
          <span key={layer.label} className="flex items-center gap-2">
            <span className="rounded-xl border border-border bg-surface-subtle px-4 py-3"><span className="block text-xs font-semibold text-primary">{layer.label}</span>{layer.value}</span>
            {i < arr.length - 1 ? <span className="text-muted">→</span> : null}
          </span>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="rounded-xl border border-border p-3"><p className="text-xs text-muted">{fact.label}</p><p className="font-semibold">{fact.value}</p></div>
        ))}
      </div>
    </article>
  );
}
