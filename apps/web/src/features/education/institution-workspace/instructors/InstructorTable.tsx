"use client";
import { Avatar, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
import { useInstructors } from "../hooks/useInstructors";
import { useInstitutionStore } from "../store/institution-ui.store";
export function InstructorTable() {
  const { instructors } = useInstructors(); const { byId } = useDepartments();
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <TableWrap>
      <thead><tr>{["Instructor", "Department", "Cohorts", "Students", "Reviews pending", "Reviews done", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {instructors.map((i) => (
          <tr key={i.id}>
            <td className={tdCls}><span className="flex items-center gap-2.5"><Avatar name={i.name} size="sm" /><span><span className="block font-medium">{i.name}</span><span className="block text-xs text-muted">{i.title} · {i.email}</span></span></span></td>
            <td className={tdCls}>{byId(i.departmentId)?.code}</td><td className={tdCls}>{i.cohorts}</td><td className={tdCls}>{i.students}</td>
            <td className={tdCls}>{i.reviewsPending}</td><td className={tdCls}>{i.reviewsDone}</td>
            <td className={tdCls}><button onClick={() => openDrawer("instructor-detail", i.id)} className="font-medium text-primary hover:underline">View</button></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
