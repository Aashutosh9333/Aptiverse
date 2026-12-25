"use client";import {input,card,Field} from "../components/career-ui";
import {useState} from "react";
export function TechnicalExplanationPractice(){const [topic,setTopic]=useState("Closures");const [text,setText]=useState("");
 return <section className={card}><h4 className="font-semibold text-ink">Technical Explanation Practice</h4>
 <div className="mt-2"><Field label="Topic"><select className={input} value={topic} onChange={e=>setTopic(e.target.value)}>
 {["Closures","Event Loop","REST vs GraphQL","Database Indexing","React Rendering"].map(t=><option key={t}>{t}</option>)}</select></Field></div>
 <textarea rows={4} className={input+" mt-2"} value={text} onChange={e=>setText(e.target.value)} placeholder={"Explain "+topic+" as if to an interviewer…"}/></section>}
