"use client";import {useState} from "react";
import {card} from "../components/career-ui";
import {STARAnswerEditor} from "./STARAnswerEditor";
export function BehavioralQuestionCard({question}:{question:string}){const [open,setOpen]=useState(false);
 return <section className={card}><button className="flex w-full justify-between text-left font-semibold text-ink" onClick={()=>setOpen(!open)}>{question}<span>{open?"−":"+"}</span></button>
 {open&&<div className="mt-3"><STARAnswerEditor question={question}/></div>}</section>}
