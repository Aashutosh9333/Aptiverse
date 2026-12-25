"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function RevisionQueue(){const{problems,toggleRevision}=usePrep();const q=problems.filter(p=>p.revision);
 return <section className={card}><h4 className="font-semibold text-ink">Revision Queue · {q.length}</h4>
 {q.length?q.map(p=><p key={p.id} className="mt-1 flex justify-between text-sm text-ink">{p.title}<button className="text-primary" onClick={()=>toggleRevision(p.id)}>Done</button></p>):
 <p className="mt-1 text-sm text-muted">Queue empty — star problems to revise them later.</p>}</section>}
