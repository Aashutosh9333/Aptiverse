"use client";
import { StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
export function PlacementOutcomeTable() {
  const placements = useInstitutionStore((s) => s.placements);
  const { byId } = useDepartments();
  return (
    <TableWrap>
      <thead><tr>{["Student", "Department", "Company", "Role", "Status", "Source"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {placements.map((p) => (
          <tr key={p.id}>
            <td className={`${tdCls} font-medium`}>{p.student}</td><td className={tdCls}>{byId(p.departmentId)?.code}</td>
            <td className={tdCls}>{p.company}</td><td className={tdCls}>{p.role}</td>
            <td className={tdCls}><StatusBadge status={p.status} /></td><td className={`${tdCls} text-muted`}>{p.source}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
