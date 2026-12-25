"use client";
import { Avatar, EmptyState, ProgressBar, StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { Student } from "../types/institution.types";
export function StudentTable({ students }: { students: Student[] }) {
  const { byId } = useDepartments();
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  if (students.length === 0) return <EmptyState title="No students match" detail="Try clearing the search or department filter. " />;
  return (
    <TableWrap>
      <thead><tr>{["Student", "Department", "Year", "Status", "Completion", "Projects", "Evidence", "Last active", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {students.map((s) => (
          <tr key={s.id}>
            <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={s.name} size="sm" /><span><span className="block font-medium">{s.name}</span><span className="block text-xs text-muted">{s.email}</span></span></span></td>
            <td className={tdCls}>{byId(s.departmentId)?.code}</td><td className={tdCls}>{s.year}</td>
            <td className={tdCls}><StatusBadge status={s.status} /></td>
            <td className={tdCls}><ProgressBar value={s.completion} /></td>
            <td className={tdCls}>{s.projects}</td><td className={tdCls}>{s.evidence}</td><td className={tdCls}>{s.lastActive}</td>
            <td className={tdCls}><button onClick={() => openDrawer("student-detail", s.id)} className="font-medium text-primary hover:underline">View</button></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
