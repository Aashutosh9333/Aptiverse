"use client";
import { StatusBadge } from "../components/studio-ui";
import { useCourses } from "../hooks/useCourses";
import { CourseDependencies } from "./CourseDependencies";
export function CourseTable() {
  const { courses } = useCourses();
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full sm:min-w-[720px] text-left">
        <thead><tr className="text-xs font-semibold text-muted">
          <th className="px-4 py-3">Course</th><th className="px-4 py-3">Content</th><th className="px-4 py-3">Used In</th>
          <th className="px-4 py-3">Dependencies</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th>
        </tr></thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id} className="border-t border-border">
              <td className="px-4 py-3"><p className="font-display text-sm font-bold text-ink">{c.title}</p>
                <p className="text-xs text-muted">{c.id} · {c.category} · {c.difficulty}</p></td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-muted">{c.modules} modules · {c.lessons} lessons · {c.hours} hrs</td>
              <td className="px-4 py-3 text-sm text-muted">{c.usedInPaths.join(", ") || "—"}</td>
              <td className="px-4 py-3"><CourseDependencies course={c} /></td>
              <td className="px-4 py-3"><StatusBadge status={c.status} version={c.version} /></td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-muted">{c.updated.replace(", 2026", "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border px-4 py-3 text-xs text-muted">Reusable courses are referenced by paths, never duplicated. Showing {courses.length} courses.</p>
    </div>
  );
}
