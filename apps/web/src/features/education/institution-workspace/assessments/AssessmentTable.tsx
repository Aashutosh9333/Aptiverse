"use client";
import { Btn, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AssessmentTable() {
  const assessments = useInstitutionStore((s) => s.assessments);
  const publishAssessment = useInstitutionStore((s) => s.publishAssessment);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  return (
    <TableWrap>
      <thead><tr>{["Assessment", "Cohort", "Questions", "Attempts", "Average", "Due", "Status", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {assessments.map((a) => (
          <tr key={a.id}>
            <td className={`${tdCls} font-medium`}>{a.title}</td>
            <td className={tdCls}>{cohorts.find((c) => c.id === a.cohortId)?.name ?? "—"}</td>
            <td className={tdCls}>{a.questions}</td><td className={tdCls}>{a.attempts}</td>
            <td className={tdCls}>{a.attempts ? `${a.averageScore}%` : "—"}</td><td className={tdCls}>{a.dueDate}</td>
            <td className={tdCls}><StatusBadge status={a.status} /></td>
            <td className={tdCls}>{a.status === "Draft" && <Btn variant="soft" onClick={() => { publishAssessment(a.id); showToast(`${a.title} published.`); }}>Publish</Btn>}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
