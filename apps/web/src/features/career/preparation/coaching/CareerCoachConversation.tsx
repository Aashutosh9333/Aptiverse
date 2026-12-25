"use client";import {btnPrimary,input} from "../components/career-ui";
import {useState} from "react";
export function CareerCoachConversation({context}:{context:string}){const [msgs,setMsgs]=useState<[string,string][]>([["coach","I reviewed your "+context.toLowerCase()+" (simulated). Your biggest lever this week is closing documented-evidence gaps."]]);
 const [text,setText]=useState("");
 const send=()=>{if(!text.trim())return;setMsgs([...msgs,["you",text],["coach","Simulated coach reply: break that into one 45-minute task today and attach evidence when done."]]);setText("");};
 return <div className="space-y-2"><div className="max-h-56 space-y-2 overflow-y-auto">{msgs.map(([who,m],i)=>
  <p key={i} className={"rounded-xl p-3 text-sm "+(who==="you"?"bg-pill text-ink":"bg-surface-subtle text-ink")}><b>{who==="you"?"You":"Coach"}:</b> {m}</p>)}</div>
 <div className="flex gap-2"><input className={input} value={text} onChange={e=>setText(e.target.value)} placeholder="Ask your career coach…"
  onKeyDown={e=>{if(e.key==="Enter")send();}}/><button className={btnPrimary} onClick={send}>Send</button></div></div>}
