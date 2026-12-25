"use client";import {useNotebookStore} from "../store/notebook-ui.store";import {ImplementationIdea} from "./ImplementationIdea";
import {btn} from "../components/notebook-ui";
export function LinkedProjects(){
 const nb=useNotebookStore();
 return <div className="space-y-2"><p className="text-xs font-bold tracking-wide text-muted">LINKED PROJECTS</p>
  {nb.projects.map(p=><ImplementationIdea key={p.id} p={p}/>)}
  <button className={btn} onClick={()=>nb.set({dialog:"link-project"})}>Link engineering project</button></div>}
