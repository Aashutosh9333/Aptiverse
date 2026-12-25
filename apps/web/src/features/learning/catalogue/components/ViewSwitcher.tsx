import { LayoutGrid, List } from "lucide-react";
export function ViewSwitcher({ grid, onGrid }: { grid: boolean; onGrid: (g: boolean) => void }) {
  return (
    <div className="flex rounded-[10px] border border-border bg-surface p-1">
      <button aria-label="Grid view" onClick={() => onGrid(true)} className={`rounded-md p-1.5 ${grid ? "bg-pill text-primary-strong" : "text-muted"}`}><LayoutGrid size={16} /></button>
      <button aria-label="List view" onClick={() => onGrid(false)} className={`rounded-md p-1.5 ${!grid ? "bg-pill text-primary-strong" : "text-muted"}`}><List size={16} /></button>
    </div>
  );
}
