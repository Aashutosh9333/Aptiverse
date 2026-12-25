"use client";
import { Btn, Card, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
import { ReviewOutcomeSummary } from "./ReviewOutcomeSummary";
import { ReviewerWorkload } from "./ReviewerWorkload";
import { LiveGatedNotice } from "../../shared/components/education-states";
export function InstitutionReviewQueue() {
  const reviews = useInstitutionStore((s) => s.reviews);
  const decideReview = useInstitutionStore((s) => s.decideReview);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  const mode = useInstitutionStore((s) => s.mode);
  if (mode === "live") return (<div className="space-y-5"><InstitutionPageHeader title="Engineering Reviews" subtitle="Independent engineering reviews arrive in a later phase; grading and feedback are live in each cohort gradebook." /><LiveGatedNotice title="Engineering Reviews is not live yet" detail="Independent engineering reviews arrive in a later phase; grading and feedback are live in each cohort gradebook. No sample data is shown for signed-in users." /></div>);
  const decide = (id: string, status: "Accepted" | "Changes requested", student: string) => {
    decideReview(id, status);
    showToast(status === "Accepted" ? `${student}'s submission accepted — evidence record created.` : `Changes requested from ${student}.`);
  };
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Engineering Reviews" subtitle="Technical evaluation of student project submissions by assigned reviewers.">
        <span className="text-sm text-muted">{reviews.filter((r) => r.status === "Awaiting review").length} awaiting review</span>
      </InstitutionPageHeader>
      <Card>
        <TableWrap>
          <thead><tr>{["Student", "Project", "Cohort", "Reviewer", "Submitted", "Status", "Decision"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r.id}>
                <td className={`${tdCls} font-medium`}>{r.student}</td><td className={tdCls}>{r.project}</td>
                <td className={tdCls}>{cohorts.find((c) => c.id === r.cohortId)?.code}</td><td className={tdCls}>{r.reviewer}</td>
                <td className={tdCls}>{r.submittedAt}</td><td className={tdCls}><StatusBadge status={r.status} /></td>
                <td className={tdCls}>
                  {r.status === "Awaiting review" ? (
                    <span className="flex gap-2"><Btn variant="soft" onClick={() => decide(r.id, "Accepted", r.student)}>Accept</Btn><Btn onClick={() => decide(r.id, "Changes requested", r.student)}>Request changes</Btn></span>
                  ) : <span className="text-xs text-muted">Decision recorded</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2"><ReviewOutcomeSummary /><ReviewerWorkload /></div>
    </div>
  );
}
