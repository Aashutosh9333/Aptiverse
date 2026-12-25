"use client";
import { SlidersHorizontal } from "lucide-react";

/** Quick filter buttons; each opens the advanced filters drawer. */
export function ReviewFilters({ onOpenFilters }: { onOpenFilters: () => void }) {
  return (
    <>
      {["Submission Type", "Technology", "Status"].map((s) => (
        <button
          key={s}
          onClick={onOpenFilters}
          className="rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-medium"
        >
          {s} ▾
        </button>
      ))}
      <button
        onClick={onOpenFilters}
        className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-semibold"
      >
        <SlidersHorizontal size={15} /> Filters
      </button>
    </>
  );
}
