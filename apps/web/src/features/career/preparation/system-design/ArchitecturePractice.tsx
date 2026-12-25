"use client";import {input,card} from "../components/career-ui";
import {useState} from "react";
export function ArchitecturePractice({scenario}:{scenario:string}){const [text,setText]=useState("");
 return <section className={card}><h4 className="font-semibold text-ink">Architecture Practice — {scenario}</h4>
 <p className="text-sm text-muted">Sketch components, data flow and trade-offs in words (sample workspace).</p>
 <textarea rows={6} className={input+" mt-2"} value={text} onChange={e=>setText(e.target.value)} placeholder="Clients → API → services → database/cache…"/>
 <p className="mt-1 text-xs text-muted">{text.trim()?text.trim().split(/\s+/).length:0} words</p></section>}
