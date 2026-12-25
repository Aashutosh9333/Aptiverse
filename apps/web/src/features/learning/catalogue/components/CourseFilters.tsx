import { SlidersHorizontal } from "lucide-react";
import { CourseSearch } from "./CourseSearch";
import { SortControl } from "./SortControl";
import { ViewSwitcher } from "./ViewSwitcher";

interface Props { query: string; onQuery: (q: string) => void; grid: boolean; onGrid: (g: boolean) => void }

export function CourseFilters({ query, onQuery, grid, onGrid }: Props) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <CourseSearch query={query} onQuery={onQuery} />
      {["Category", "Difficulty", "Duration"].map((f) => (
        <button key={f} className="rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-muted">{f} ▾</button>
      ))}
      <button className="flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-sm font-medium"><SlidersHorizontal size={15} />Filters</button>
      <SortControl />
      <ViewSwitcher grid={grid} onGrid={onGrid} />
    </div>
  );
}
