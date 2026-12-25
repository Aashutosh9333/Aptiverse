"use client";
import type {Skill} from "../types/career.types";import {SkillEvidenceBadge} from "./SkillEvidenceBadge";
export function SkillComparisonTable({rows,onSelect}:{rows:Skill[];onSelect:(s:Skill)=>void}){return <div className="overflow-x-auto">
 <table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted"><th className="py-2">Skill</th><th>Category</th><th>Target</th><th>Current Evidence</th><th>Coverage</th><th>Verified</th></tr></thead>
 <tbody>{rows.map(s=><tr key={s.id} className="cursor-pointer border-b border-border hover:bg-surface-subtle" onClick={()=>onSelect(s)}>
  <td className="py-2.5 font-medium text-ink">{s.name}</td><td className="text-muted">{s.category}</td><td className="text-muted">{s.target}</td>
  <td className="text-muted">{s.evidence}</td><td><SkillEvidenceBadge coverage={s.coverage}/></td><td className="text-muted">{s.verified?"Verified":"—"}</td></tr>)}</tbody></table>
 {rows.length===0&&<p className="py-6 text-center text-sm text-muted">No skills in this category.</p>}</div>}
