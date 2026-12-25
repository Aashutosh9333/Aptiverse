"use client";
import { Card, ProgressBar } from "../../shared/components/education-ui";
import { useInstructors } from "../hooks/useInstructors";
export function InstructorWorkload() {
  const { instructors, pendingReviews } = useInstructors();
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Reviewer Workload</h2>
      <p className="text-sm text-muted">{pendingReviews} submissions awaiting review across instructors.</p>
      <ul className="mt-4 space-y-3">
        {instructors.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">{i.name}</span>
            <span className="flex items-center gap-3 text-muted"><span>{i.reviewsPending} pending</span><span>{i.reviewsDone} done</span>
            <ProgressBar value={i.reviewsDone + i.reviewsPending === 0 ? 100 : Math.round((i.reviewsDone / (i.reviewsDone + i.reviewsPending)) * 100)} label="Reviews completed share" /></span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
