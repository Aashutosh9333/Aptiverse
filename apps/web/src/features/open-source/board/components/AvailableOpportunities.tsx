"use client";
import type { Task } from "../data/tasks.mock";
import { TaskRow } from "./TaskRow";

export function AvailableOpportunities({ filtered, grid, onClearFilters }: {
  filtered: Task[];
  grid: boolean;
  onClearFilters: () => void;
}) {
  return (
    <section className="mt-9">
      <h2 className="font-display text-lg font-bold">Available Opportunities <span className="text-sm font-medium text-muted">({filtered.length} shown · 24 open tasks)</span></h2>
      {filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display font-bold">No tasks match</p>
          <p className="mt-1 text-sm text-muted">Try another search or filter.</p>
          <button onClick={onClearFilters}
            className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Clear filters</button>
        </div>
      ) : (
        <div className={`mt-4 overflow-hidden rounded-2xl border border-border bg-surface ${grid ? "grid md:grid-cols-2 [&>article]:border-b" : ""}`}>
          {filtered.map((t) => <TaskRow key={t.id} t={t} />)}
        </div>
      )}
    </section>
  );
}
