"use client";
import { ProgressBar, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
export function DepartmentTable() {
  const { departments } = useDepartments();
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  return (
    <TableWrap>
      <thead><tr>{["Department", "Head", "Students", "Cohorts", "Completion", "Projects", "Evidence", ""].map((h, i) => <th key={i} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {departments.map((d) => (
          <tr key={d.id}>
            <td className={`${tdCls} font-medium`}>{d.name}</td><td className={tdCls}>{d.head}</td><td className={tdCls}>{d.students}</td>
            <td className={tdCls}>{d.activeCohorts}</td><td className={tdCls}><ProgressBar value={d.learningCompletion} /></td>
            <td className={tdCls}>{d.projectsCompleted}</td><td className={tdCls}>{d.validEvidence}</td>
            <td className={tdCls}><button onClick={() => openDrawer("department-detail", d.id)} className="font-medium text-primary hover:underline">View</button></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
