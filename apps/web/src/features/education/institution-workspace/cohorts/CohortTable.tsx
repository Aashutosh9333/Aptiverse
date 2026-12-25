"use client";
import Link from "next/link";
import { EmptyState, ProgressBar, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useDepartments } from "../hooks/useDepartments";
import type { Cohort } from "../types/institution.types";
export function CohortTable({ cohorts }: { cohorts: Cohort[] }) {
  const { byId } = useDepartments(); const { cohortHref } = useCohorts();
  if (cohorts.length === 0) return <EmptyState title="No cohorts match" detail="Try clearing the department or status filter." />;
  return (
    <TableWrap>
      <thead><tr>{["Cohort", "Department", "Instructor", "Students", "Completion", "Program", "Status", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {cohorts.map((c) => (
          <tr key={c.id}>
            <td className={tdCls}><span className="block font-medium">{c.name}</span><span className="block text-xs text-muted">{c.code}</span></td>
            <td className={tdCls}>{byId(c.departmentId)?.code}</td><td className={tdCls}>{c.instructor}</td><td className={tdCls}>{c.students}</td>
            <td className={tdCls}><ProgressBar value={c.completion} /></td><td className={tdCls}>{c.program}</td>
            <td className={tdCls}><StatusBadge status={c.status} /></td>
            <td className={tdCls}><Link href={cohortHref(c.id)} className="font-medium text-primary hover:underline">Open</Link></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
