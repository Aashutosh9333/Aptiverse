"use client";
import type { Difficulty } from "../types/interview.types";
import { label } from "../components/interview-ui";

export function DifficultySelector({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  return (
    <div>
      <span className={label}>Difficulty</span>
      <div className="flex gap-2" role="radiogroup" aria-label="Difficulty">
        {(["Beginner", "Intermediate", "Advanced"] as Difficulty[]).map((d) => (
          <button key={d} role="radio" aria-checked={value === d} onClick={() => onChange(d)}
            className={`rounded-[10px] border px-3 py-2 text-sm font-medium ${value === d ? "border-primary bg-pill text-primary-strong" : "border-border text-muted"}`}>{d}</button>
        ))}
      </div>
    </div>
  );
}
