"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function SkillRecommendations(){const skills=usePrep(s=>s.skills);const gaps=skills.filter(s=>s.coverage!=="Documented");
 return <section className={card}><h3 className="font-display font-bold text-ink">Recommendations</h3>
 {gaps.length===0&&<p className="mt-2 text-sm text-muted">No gaps to close right now.</p>}<div className="mt-2 space-y-2">{gaps.map(s=><p key={s.id} className="text-sm text-ink"><b>{s.name}:</b> <span className="text-muted">{s.next}</span></p>)}</div></section>}
