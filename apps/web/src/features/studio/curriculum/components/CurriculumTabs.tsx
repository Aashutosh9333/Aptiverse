"use client";
import { useContentReviews } from "../hooks/useContentReviews";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { StudioTab } from "../types/curriculum.types";
export function CurriculumTabs() {
  const s = useCurriculumStore();
  const { pending } = useContentReviews();
  const tabs: { id: StudioTab; label: string; count?: number }[] = [
    { id: "paths", label: "Learning Paths", count: s.paths.filter((p) => !p.archived).length },
    { id: "courses", label: "Courses", count: s.totals?.courses ?? s.courses.length },
    { id: "modules", label: "Modules" },
    { id: "lessons", label: "Lessons", count: s.totals?.lessons ?? s.lessons.length },
    { id: "exercises", label: "Exercises" },
    { id: "resources", label: "Resources" },
    { id: "reviews", label: "Content Reviews", count: pending },
    { id: "archived", label: "Archived" },
  ];
  return (
    <nav aria-label="Curriculum sections" className="mt-5 flex flex-wrap gap-1 border-b border-border">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => s.set({ tab: t.id, page: 1 })}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${s.tab === t.id ? "border-primary text-primary-strong" : "border-transparent text-muted hover:text-ink"}`}>
          {t.label}
          {t.count !== undefined && <span className="rounded-full bg-pill px-1.5 text-xs text-primary-strong">{t.count}</span>}
        </button>
      ))}
    </nav>
  );
}
