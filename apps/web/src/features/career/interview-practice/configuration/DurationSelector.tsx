"use client";
import { label } from "../components/interview-ui";

export function DurationSelector({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <span className={label}>Duration</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Duration">
        {[15, 30, 45, 60, 90].map((d) => (
          <button key={d} role="radio" aria-checked={value === d} onClick={() => onChange(d)}
            className={`rounded-[10px] border px-3 py-2 text-sm font-medium ${value === d ? "border-primary bg-pill text-primary-strong" : "border-border text-muted"}`}>{d}m</button>
        ))}
      </div>
    </div>
  );
}
