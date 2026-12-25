"use client";import {card,Bar} from "../components/career-ui";
export function ProjectReadinessCard({title,percent,note}:{title:string;percent:number;note:string}){return <div className={card}>
 <p className="flex justify-between font-semibold text-ink">{title}<span className="text-muted">{percent}%</span></p>
 <div className="my-2"><Bar value={percent}/></div><p className="text-sm text-muted">{note}</p></div>}
