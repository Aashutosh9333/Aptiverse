import { CheckCircle2 } from "lucide-react";
import type { ProgressDemoItem } from "../types/task.types";

/** One expected-behaviour demo of the CourseProgress component being built. */
export function ProgressDemo({ label, value }: ProgressDemoItem) {
  return (
    <div className="rounded-xl border border-border bg-canvas p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="flex items-center gap-1 font-semibold">
          {value === 100 ? <CheckCircle2 size={15} className="text-success" /> : null}{value}%
        </span>
      </div>
      <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-subtle">
        <div className={`h-full rounded-full ${value === 100 ? "bg-success" : "bg-primary-filled"}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
