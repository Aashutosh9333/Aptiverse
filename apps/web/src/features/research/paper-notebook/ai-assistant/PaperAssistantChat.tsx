"use client";
import {useState} from "react";
import {usePaperAssistant} from "../hooks/usePaperAssistant";
import {btnPrimary,input} from "../components/notebook-ui";
import {SuggestedQuestions} from "./SuggestedQuestions";
import {SourceGroundedResponse} from "./SourceGroundedResponse";
export function PaperAssistantChat(){
 const{msgs,ask}=usePaperAssistant();const[q,setQ]=useState("");
 return <div className="space-y-3">
  <p className="rounded-lg bg-warning-soft p-2 text-xs text-warning-strong">Simulated AI assistant — demo responses only, not a connected model.</p>
  {msgs.map((m,i)=>m.role==="user"
   ?<p key={i} className="ml-8 rounded-xl bg-pill p-3 text-sm text-ink">{m.text}</p>
   :<SourceGroundedResponse key={i} text={m.text}/>)}
  <SuggestedQuestions onAsk={ask}/>
  <div className="flex gap-2"><input className={input} placeholder="Ask about this paper…" value={q}
   onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&q.trim()){ask(q);setQ("")}}} aria-label="Ask the paper assistant"/>
  <button className={btnPrimary} onClick={()=>{if(q.trim()){ask(q);setQ("")}}}>Ask</button></div></div>}
