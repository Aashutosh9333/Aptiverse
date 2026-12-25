"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AssessmentResults() {
  const assessments = useInstitutionStore((s) => s.assessments.filter((a) => a.attempts > 0));
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Assessment Results</h2>
      <p className="text-sm text-muted">Average scores are cohort aggregates — individual results stay with the student and instructor.</p>
      <ul className="mt-4 space-y-3">
        {assessments.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{a.title}</span>
            <span className="flex items-center gap-3 text-muted"><span>{a.attempts} attempts</span><ProgressBar value={a.averageScore} label="Average score" /></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
