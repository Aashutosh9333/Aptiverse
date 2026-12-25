"use client";import {card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function MilestoneProgressChart(){const stages=usePrep(s=>s.stages);return <section className={card}><h4 className="font-semibold text-ink">Milestone Progress</h4>
 {stages.length===0&&<p className="mt-3 text-sm text-muted">No roadmap milestones yet.</p>}<div className="mt-3 space-y-2">{stages.map(s=><div key={s.id}><p className="flex justify-between text-sm text-ink">{s.title}<span className="text-muted">{s.percent}%</span></p><Bar value={s.percent}/></div>)}</div></section>}
