"use client";import {input,Field} from "../components/career-ui";
import {useState} from "react";
export function STARAnswerEditor({question}:{question:string}){const [v,setV]=useState({s:"",t:"",a:"",r:""});
 const set=(k:string)=> (e:React.ChangeEvent<HTMLTextAreaElement>)=>setV({...v,[k]:e.target.value});
 return <div className="space-y-2"><p className="font-medium text-ink">{question}</p>
 {([["s","Situation"],["t","Task"],["a","Action"],["r","Result"]] as const).map(([k,label])=>
  <Field key={k} label={label}><textarea rows={2} className={input} value={v[k]} onChange={set(k)}/></Field>)}
 <p className="text-xs text-muted">{Object.values(v).filter(x=>x.trim().length>10).length}/4 STAR parts drafted</p></div>}
