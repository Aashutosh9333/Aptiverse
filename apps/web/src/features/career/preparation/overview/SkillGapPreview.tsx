"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {SkillEvidenceBadge} from "../skills/SkillEvidenceBadge";
export function SkillGapPreview(){const set=usePrep(s=>s.set);const skills=usePrep(s=>s.skills);const role=usePrep(s=>s.role);const rows=skills.slice(0,6);
 return <section className={card}><div className="flex justify-between"><div><h3 className="font-display text-lg font-bold text-ink">Target Role Skill Gaps</h3>
 <p className="text-sm text-muted">Competencies benchmarked against {role||"your target role"} · coverage, not an employability score</p></div>
 <button className="text-sm font-medium text-primary" onClick={()=>set({tab:"skills"})}>View All {skills.length} Skills →</button></div>
 {rows.length===0?<p className="mt-3 text-sm text-muted">No skill-gap data yet — set a career goal to benchmark your skills.</p>:<div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted"><th className="py-2">Skill</th><th>Target Level</th><th>Current Evidence</th><th>Coverage</th><th>Action</th></tr></thead>
 <tbody>{rows.map(s=><tr key={s.id} className="border-b border-border"><td className="py-2.5 font-medium text-ink">{s.name}</td><td className="text-muted">{s.target}</td><td className="text-muted">{s.evidence}</td>
 <td><SkillEvidenceBadge coverage={s.coverage}/></td><td>{s.coverage==="Gap"?<button className="font-medium text-primary" onClick={()=>set({tab:"practice"})}>{s.name.includes("Data")?"Start Practice":"Explore Roadmap"}</button>:<span className="text-muted">{s.verified?"Verified":"In progress"}</span>}</td></tr>)}</tbody></table></div>}</section>}
