"use client";import {card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function PreparationModuleGrid(){const set=usePrep(s=>s.set);const modules=usePrep(s=>s.modules);
 return <section><h3 className="mb-3 font-display text-lg font-bold text-ink">Preparation Modules</h3>
 <div className="grid gap-3 sm:grid-cols-2">{modules.map(m=><button key={m.title} onClick={()=>set({tab:m.tab})} className={card+" text-left hover:bg-surface-subtle"}>
  <span className="flex justify-between text-sm font-semibold text-ink">{m.title}<span className="text-muted">{m.value}</span></span>
  <span className="mt-3 block"><Bar value={m.percent}/></span></button>)}</div></section>}
