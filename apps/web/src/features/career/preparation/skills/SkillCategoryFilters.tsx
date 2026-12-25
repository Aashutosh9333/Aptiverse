"use client";import {chip,btn} from "../components/career-ui";import {usePrep} from "../store/preparation-ui.store";
export function SkillCategoryFilters({value,onChange}:{value:string;onChange:(v:string)=>void}){const skills=usePrep(s=>s.skills);const cats=["All",...Array.from(new Set(skills.map(s=>s.category)))];
 return <div className="flex flex-wrap gap-2">{cats.map(c=><button key={c} onClick={()=>onChange(c)} className={value===c?chip:btn}>{c}</button>)}</div>}
