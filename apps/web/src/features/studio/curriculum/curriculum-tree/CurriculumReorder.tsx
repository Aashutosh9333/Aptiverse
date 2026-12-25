"use client";
import { ArrowUpDown } from "lucide-react";
import { useCurriculumReorder } from "../hooks/useCurriculumReorder";
export function CurriculumReorder() {
  const { reorderMode, toggle } = useCurriculumReorder();
  return (
    <button onClick={toggle} aria-pressed={reorderMode}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${reorderMode ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`}>
      <ArrowUpDown size={13} /> Reorder
    </button>
  );
}
