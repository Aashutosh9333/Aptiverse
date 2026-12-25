"use client";
export function GenerationProgress({ progress }: { progress: number }) {
  const step = progress < 40 ? "Outlining courses…" : progress < 80 ? "Sequencing modules and prerequisites…" : "Validating structure…";
  return (
    <div className="py-6" role="status">
      <p className="text-sm font-semibold text-ink">{step}</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface-subtle">
        <div className="h-full rounded-full bg-accent-purple transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{progress}% · template generation (simulation)</p>
    </div>
  );
}
