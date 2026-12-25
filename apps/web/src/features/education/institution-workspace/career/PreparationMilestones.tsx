"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
const MILESTONES = [
  { label: "Portfolio published", done: 312, total: 420 },
  { label: "Resume reviewed", done: 268, total: 420 },
  { label: "Mock interview completed", done: 154, total: 420 },
  { label: "Engineering evidence shared", done: 198, total: 420 },
  { label: "Application readiness check", done: 121, total: 420 },
];
export function PreparationMilestones() {
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Preparation Milestones</h2>
      <p className="text-sm text-muted">Final-year cohort progress toward career readiness.</p>
      <ul className="mt-4 space-y-3">
        {MILESTONES.map((m) => (
          <li key={m.label} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{m.label}</span>
            <span className="flex items-center gap-3 text-muted"><span>{m.done} / {m.total} students</span><ProgressBar value={Math.round((m.done / m.total) * 100)} /></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
