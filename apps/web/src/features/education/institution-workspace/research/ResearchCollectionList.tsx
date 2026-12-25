"use client";
import { ProgressBar, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function ResearchCollectionList() {
  const research = useInstitutionStore((s) => s.research);
  const { cohorts } = useCohorts();
  return (
    <TableWrap>
      <thead><tr>{["Collection", "Cohort", "Papers", "Assigned by", "Reading completion"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {research.map((r) => (
          <tr key={r.id}>
            <td className={`${tdCls} font-medium`}>{r.collection}</td>
            <td className={tdCls}>{cohorts.find((c) => c.id === r.cohortId)?.name ?? "—"}</td>
            <td className={tdCls}>{r.papers}</td><td className={tdCls}>{r.assignedBy}</td>
            <td className={tdCls}><ProgressBar value={r.completion} /></td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
