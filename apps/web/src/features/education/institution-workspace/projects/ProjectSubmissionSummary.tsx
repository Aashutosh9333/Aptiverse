"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function ProjectSubmissionSummary() {
  const projects = useInstitutionStore((s) => s.projects);
  const submissions = projects.reduce((a, p) => a + p.submissions, 0);
  const reviewed = projects.reduce((a, p) => a + p.reviewed, 0);
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Submission Summary</h2>
      <p className="text-sm text-muted">{reviewed} of {submissions} submissions reviewed.</p>
      <div className="mt-3"><ProgressBar value={submissions === 0 ? 0 : Math.round((reviewed / submissions) * 100)} label="Reviewed share" /></div>
    </Card>
  );
}
