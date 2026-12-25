"use client";
import { ProgressBar, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function ProjectAssignmentTable() {
  const projects = useInstitutionStore((s) => s.projects);
  const { cohorts } = useCohorts();
  return (
    <TableWrap>
      <thead><tr>{["Project", "Cohort", "Instructor", "Submissions", "Reviewed", "Deadline", "Status"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {projects.map((p) => (
          <tr key={p.id}>
            <td className={`${tdCls} font-medium`}>{p.title}</td>
            <td className={tdCls}>{cohorts.find((c) => c.id === p.cohortId)?.name ?? "—"}</td>
            <td className={tdCls}>{p.instructor}</td><td className={tdCls}>{p.submissions}</td>
            <td className={tdCls}><span className="flex items-center gap-2">{p.reviewed}<ProgressBar value={p.submissions === 0 ? 0 : Math.round((p.reviewed / p.submissions) * 100)} /></span></td>
            <td className={tdCls}>{p.deadline}</td><td className={tdCls}><StatusBadge status={p.status} /></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
