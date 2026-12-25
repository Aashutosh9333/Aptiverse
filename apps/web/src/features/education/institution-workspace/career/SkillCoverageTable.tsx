"use client";
import { ProgressBar, TableWrap, tdCls, thCls } from "../../shared/components/education-ui";
import { useInstitutionAnalytics } from "../hooks/useInstitutionAnalytics";
export function SkillCoverageTable() {
  const { skills } = useInstitutionAnalytics();
  return (
    <TableWrap>
      <thead><tr>{["Skill", "Students learning", "Curriculum coverage", "Review-backed evidence"].map((h) => <th key={h} className={thCls}>{h}</th>)}</tr></thead>
      <tbody>
        {skills.map((s) => (
          <tr key={s.skill}><td className={`${tdCls} font-medium`}>{s.skill}</td><td className={tdCls}>{s.students}</td>
          <td className={tdCls}><ProgressBar value={s.coverage} /></td><td className={tdCls}>{s.evidence} records</td></tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
