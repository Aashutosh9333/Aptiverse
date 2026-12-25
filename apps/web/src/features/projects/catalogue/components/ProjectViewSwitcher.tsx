"use client";
import { LayoutGrid, List } from "lucide-react";

interface Props {
  grid: boolean;
  onGridChange: (grid: boolean) => void;
}

export function ProjectViewSwitcher({ grid, onGridChange }: Props) {
  return (
    <div className="flex rounded-[10px] border border-border bg-surface p-1">
      <button onClick={() => onGridChange(true)} aria-label="Grid view" className={`rounded-lg p-2 ${grid ? "bg-pill text-primary-strong" : "text-muted"}`}><LayoutGrid size={16} /></button>
      <button onClick={() => onGridChange(false)} aria-label="List view" className={`rounded-lg p-2 ${!grid ? "bg-pill text-primary-strong" : "text-muted"}`}><List size={16} /></button>
    </div>
  );
}
