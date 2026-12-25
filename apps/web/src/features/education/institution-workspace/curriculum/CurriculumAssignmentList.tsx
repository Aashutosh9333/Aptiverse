"use client";
import { Btn, EmptyState, ProgressBar, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function CurriculumAssignmentList() {
  const curriculum = useInstitutionStore((s) => s.curriculum);
  const publishCurriculum = useInstitutionStore((s) => s.publishCurriculum);
  const showToast = useInstitutionStore((s) => s.showToast);
  const { cohorts } = useCohorts();
  if (curriculum.length === 0) return <EmptyState title="No curriculum assignments" detail="Assign a learning path to a cohort to get started." />;
  return (
    <TableWrap>
      <thead><tr>{["Learning path", "Cohort", "Version", "Assigned by", "Due", "Completion", "Status", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {curriculum.map((c) => (
          <tr key={c.id}>
            <td className={`${tdCls} font-medium`}>{c.path}</td>
            <td className={tdCls}>{cohorts.find((x) => x.id === c.cohortId)?.name ?? "—"}</td>
            <td className={tdCls}>{c.version}</td><td className={tdCls}>{c.assignedBy}</td><td className={tdCls}>{c.dueDate}</td>
            <td className={tdCls}><ProgressBar value={c.completion} /></td>
            <td className={tdCls}><StatusBadge status={c.status} /></td>
            <td className={tdCls}>{c.status !== "Published" && <Btn variant="soft" onClick={() => { publishCurriculum(c.id); showToast(`${c.path} published to cohort.`); }}>Publish</Btn>}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
