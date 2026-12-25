"use client";
import { useCurriculumVersions } from "../hooks/useCurriculumVersions";
export function LearnerImpactPreview() {
  const { versions } = useCurriculumVersions();
  const published = versions.find((v) => v.status === "Published");
  return (
    <div className="rounded-xl bg-surface-subtle p-3 text-sm text-muted">
      <p className="font-semibold text-ink">Learner impact</p>
      <p className="mt-1">{published ? `${published.learners} learners are on ${published.version}. ` : ""}
        Enrollments stay pinned to their version; learners migrate only when they choose or finish the current module.
        Progress records are never rewritten by a publish.</p>
    </div>
  );
}
