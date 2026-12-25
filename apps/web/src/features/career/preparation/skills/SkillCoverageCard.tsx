"use client";import {card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";import {documentedCount} from "../utils/career.utils";
export function SkillCoverageCard(){const skills=usePrep(s=>s.skills);const d=documentedCount(skills);
 return <section className={card}><h3 className="font-display font-bold text-ink">Skill Coverage</h3>
 <p className="mt-1 font-display text-3xl font-bold text-ink">{d}/{skills.length}</p>
 <p className="text-sm text-muted">competencies documented with evidence. Coverage is not an employability score.</p>
 <div className="mt-3"><Bar value={skills.length?d/skills.length*100:0}/></div></section>}
