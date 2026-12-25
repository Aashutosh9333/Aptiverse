"use client";import {btnPrimary,card,Badge} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function DailyChallenge(){const{problems,cycleProblem}=usePrep();const p=problems.find(x=>x.status!=="Solved")||problems[0];
 return <section className={card}><h4 className="font-semibold text-ink">Daily Challenge</h4>
 <p className="mt-1 text-sm text-ink">{p.title} <Badge>{p.difficulty}</Badge> <span className="text-muted">{p.topic} · {p.status}</span></p>
 <button className={btnPrimary+" mt-2"} onClick={()=>cycleProblem(p.id)}>Mark Progress</button></section>}
