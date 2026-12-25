"use client";import {chip,btn} from "../components/career-ui";
export function CoachContextSelector({value,onChange}:{value:string;onChange:(v:string)=>void}){const ctx=["Skill Gaps","Resume","Roadmap","Interview Prep"];
 return <div className="flex flex-wrap gap-2">{ctx.map(c=><button key={c} onClick={()=>onChange(c)} className={value===c?chip:btn}>{c}</button>)}</div>}
