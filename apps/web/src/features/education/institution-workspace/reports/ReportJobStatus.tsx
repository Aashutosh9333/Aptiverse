"use client";
import { StatusBadge, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function ReportJobStatus() {
  const reports = useInstitutionStore((s) => s.reports);
  return (
    <TableWrap>
      <thead><tr>{["Report", "Format", "Created", "Status"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {reports.map((r) => (
          <tr key={r.id}><td className={`${tdCls} font-medium`}>{r.name}</td><td className={tdCls}>{r.format}</td><td className={tdCls}>{r.createdAt}</td><td className={tdCls}><StatusBadge status={r.status} /></td></tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
