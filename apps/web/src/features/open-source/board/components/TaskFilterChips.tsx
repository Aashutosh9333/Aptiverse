"use client";
import { chips } from "../data/board.data";

export function TaskFilterChips({ chip, setChip }: { chip: string; setChip: (chip: string) => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {chips.map((c) => (
        <button key={c} onClick={() => setChip(c)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${chip === c ? "bg-pill text-primary-strong" : "border border-border bg-surface text-muted hover:text-ink"}`}>{c}</button>
      ))}
    </div>
  );
}
