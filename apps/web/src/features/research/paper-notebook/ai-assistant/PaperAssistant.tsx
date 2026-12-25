"use client";
import {PaperContextSelector} from "./PaperContextSelector";
import {PaperAssistantChat} from "./PaperAssistantChat";
import {useNotebookStore} from "../store/notebook-ui.store";
import {btn} from "../components/notebook-ui";
export function PaperAssistant(){
 const set=useNotebookStore(s=>s.set);
 return <div className="space-y-3"><PaperContextSelector/><PaperAssistantChat/>
  <div className="flex flex-wrap gap-2">
   <button className={btn} onClick={()=>set({view:"math"})}>Mathematical explanation</button>
   <button className={btn} onClick={()=>set({view:"diagram"})}>Diagram explanation</button>
   <button className={btn} onClick={()=>set({view:"code"})}>Code implementation</button></div></div>}
