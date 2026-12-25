"use client";import {chip,btn} from "../components/career-ui";
export function CareerResourceFilters({value,onChange}:{value:string;onChange:(v:string)=>void}){const kinds=["All","Handbook","Practice Set","Checklist","Guide","Roadmap","Workbook","Saved"];
 return <div className="flex flex-wrap gap-2">{kinds.map(k=><button key={k} onClick={()=>onChange(k)} className={value===k?chip:btn}>{k}</button>)}</div>}
