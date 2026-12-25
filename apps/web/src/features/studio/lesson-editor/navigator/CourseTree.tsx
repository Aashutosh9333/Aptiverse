"use client";
import type { NavigatorModule } from "../types/lesson.types";
import ModuleTree from "./ModuleTree";
export default function CourseTree({modules,openIds,selectedId,onToggle,onSelect}:{modules:NavigatorModule[];openIds:Set<string>;selectedId:string;onToggle:(id:string)=>void;onSelect:(id:string,title:string)=>void}){
  return <div className="space-y-1">{modules.map(m=><ModuleTree key={m.id} mod={m} open={openIds.has(m.id)} selectedId={selectedId} onToggle={()=>onToggle(m.id)} onSelect={onSelect}/>)}</div>;
}
