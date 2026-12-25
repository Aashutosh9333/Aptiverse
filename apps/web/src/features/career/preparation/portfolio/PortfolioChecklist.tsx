"use client";import {card,Bar} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
const items=["Project screenshots","Live demo links","Architecture notes","README with setup steps","Evidence linked to projects","Contact + resume linked"];
export function PortfolioChecklist(){const{portfolioDone,toggleIn}=usePrep();
 return <section className={card}><h4 className="font-semibold text-ink">Portfolio Checklist · {Math.round(portfolioDone.length/items.length*100)}%</h4>
 <div className="my-2"><Bar value={portfolioDone.length/items.length*100}/></div>
 <div className="space-y-2">{items.map(i=><label key={i} className="flex cursor-pointer gap-2 text-sm text-ink">
  <input type="checkbox" checked={portfolioDone.includes(i)} onChange={()=>toggleIn("portfolioDone",i)} className="accent-[var(--primary-filled)]"/>{i}</label>)}</div></section>}
