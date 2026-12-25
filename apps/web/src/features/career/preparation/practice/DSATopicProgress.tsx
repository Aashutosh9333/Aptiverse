"use client";import {Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function DSATopicProgress(){const problems=usePrep(s=>s.problems);
 const topics=[...new Set(problems.map(p=>p.topic))];
 return <div className="space-y-2">{topics.map(t=>{const list=problems.filter(p=>p.topic===t);const solved=list.filter(p=>p.status==="Solved").length;
  return <div key={t}><p className="flex justify-between text-sm text-ink">{t}<span className="text-muted">{solved}/{list.length}</span></p><Bar value={solved/list.length*100}/></div>})}</div>}
