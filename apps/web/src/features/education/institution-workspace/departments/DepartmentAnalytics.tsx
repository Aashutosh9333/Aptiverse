"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
export function DepartmentAnalytics() {
  const { departments } = useDepartments();
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Department Analytics</h2>
      <p className="text-sm text-muted">Learning completion and evidence coverage by department.</p>
      <ul className="mt-4 space-y-3">
        {departments.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{d.name}</span>
            <span className="flex items-center gap-4 text-muted"><ProgressBar value={d.learningCompletion} /><span>{d.validEvidence} evidence</span><span>{d.projectsCompleted} projects</span></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
