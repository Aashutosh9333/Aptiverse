"use client";
import { BookOpen, FileText, GitBranch, Hourglass, Users } from "lucide-react";
import { useContentReviews } from "../hooks/useContentReviews";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function CurriculumMetrics() {
  const paths = useCurriculumStore((s) => s.paths).filter((p) => !p.archived);
  const totals = useCurriculumStore((s) => s.totals);
  const { pending } = useContentReviews();
  const published = paths.filter((p) => p.status === "Published").length;
  const cards = [
    { label: "Learning Paths", value: paths.length, note: `${published} published · ${paths.length - published} unpublished`, icon: GitBranch, tone: "bg-pill text-primary-strong" },
    { label: "Courses", value: totals?.courses ?? 0, note: "Reusable across paths", icon: BookOpen, tone: "bg-surface-subtle text-accent-cyan" },
    { label: "Lessons", value: totals?.lessons ?? 0, note: "Across all courses", icon: FileText, tone: "bg-pill text-accent-purple" },
    { label: "Pending Reviews", value: pending, note: "Content awaiting review", icon: Hourglass, tone: "bg-pill text-accent-purple" },
    { label: "Enrollments", value: (totals?.enrollments ?? 0).toLocaleString("en-IN"), note: `${totals?.completions ?? 0} lesson completions`, icon: Users, tone: "bg-success-soft text-success-strong" },
  ];
  return (
    <section aria-label="Curriculum metrics" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between"><p className="text-xs font-medium text-muted">{c.label}</p>
            <span className={`rounded-lg p-1.5 ${c.tone}`}><c.icon size={16} /></span></div>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{c.value}</p>
          <p className="text-xs text-muted">{c.note}</p>
        </div>
      ))}
    </section>
  );
}
