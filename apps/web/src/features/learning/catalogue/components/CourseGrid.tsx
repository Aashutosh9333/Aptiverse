"use client";
import { CourseCard } from "./CourseCard";
import { CourseListItem } from "./CourseListItem";
import { CataloguePagination } from "./CataloguePagination";
import type { Course } from "../types/catalogue.types";

interface Props {
  filtered: Course[]; grid: boolean; saved: Set<string>;
  onToggleSave: (title: string) => void; onClearFilters: () => void;
}

export function CourseGrid({ filtered, grid, saved, onToggleSave, onClearFilters }: Props) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">All Courses</h2>
          <p className="text-sm text-muted">Showing {filtered.length} of 48 courses · sample catalogue</p>
        </div>
        <span className="text-sm text-muted">Sort by: <b className="text-ink">Recommended</b></span>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display font-bold">No courses match</p>
          <p className="mt-1 text-sm text-muted">Try another search or clear the topic filter.</p>
          <button onClick={onClearFilters} className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Clear filters</button>
        </div>
      ) : (
        <div className={grid ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
          {filtered.map((c) => grid
            ? <CourseCard key={c.title} c={c} grid saved={saved.has(c.title)} onToggleSave={onToggleSave} />
            : <CourseListItem key={c.title} c={c} saved={saved.has(c.title)} onToggleSave={onToggleSave} />)}
        </div>
      )}
      <CataloguePagination shown={filtered.length} />
    </section>
  );
}
