"use client";import {card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function SkillCoverageChart(){const skills=usePrep(s=>s.skills);const cats=Array.from(new Set(skills.map(s=>s.category)));
 return <section className={card}><h4 className="font-semibold text-ink">Skill Coverage by Category</h4><div className="mt-3 space-y-2">
 {cats.map(c=>{const list=skills.filter(s=>s.category===c);const d=list.filter(s=>s.coverage==="Documented").length;
  return <div key={c}><p className="flex justify-between text-sm text-ink">{c}<span className="text-muted">{d}/{list.length} documented</span></p>
  <Bar value={list.length?d/list.length*100:0} tone="bg-success"/></div>})}</div></section>}
