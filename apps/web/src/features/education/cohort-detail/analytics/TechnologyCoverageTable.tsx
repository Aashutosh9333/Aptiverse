"use client";
import {Card,SectionTitle,TableWrap,thCls,tdCls,ProgressBar} from "../components/cohort-ui";
import {useCohortAnalytics} from "../hooks/useCohortAnalytics";
export function TechnologyCoverageTable(){
  const {techCoverage}=useCohortAnalytics();
  return <Card><SectionTitle title="Technology Coverage" detail="Curriculum coverage is not a verified skill score; evidence counts shown separately"/>
  <TableWrap><thead><tr>{["Technology","Curriculum coverage","Students with evidence"].map(h=>(<th key={h} className={thCls}>{h}</th>))}</tr></thead>
  <tbody>{techCoverage.map(t=>(<tr key={t.tech}><td className={`${tdCls} font-medium`}>{t.tech}</td><td className={tdCls}><ProgressBar value={t.coverage}/></td><td className={tdCls}>{t.evidence}</td></tr>))}</tbody></TableWrap></Card>;
}
