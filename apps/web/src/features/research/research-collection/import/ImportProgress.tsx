"use client";
import { LoaderCircle } from "lucide-react";
import { ReadingProgress } from "../../shared/components/ReadingProgress";
export function ImportProgress({ progress, label }: { progress: number; label: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-subtle p-6 text-center" aria-busy="true">
      <LoaderCircle aria-hidden className="mx-auto h-8 w-8 animate-spin text-primary" />
      <h3 className="mt-3 font-display font-bold text-ink">Processing document…</h3>
      <p className="mt-1 text-sm text-muted">{label} (simulated — no file leaves your browser)</p>
      <div className="mt-4 flex items-center justify-center gap-3">
        <ReadingProgress progress={progress} className="w-56" />
        <span className="text-sm font-bold text-primary">{progress}%</span>
      </div>
    </div>
  );
}
