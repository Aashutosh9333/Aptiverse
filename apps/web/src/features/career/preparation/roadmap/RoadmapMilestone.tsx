"use client";import {card,Bar,Badge} from "../components/career-ui";
import type {RoadmapStage} from "../types/career.types";
export function RoadmapMilestone({stage,index}:{stage:RoadmapStage;index:number}){return <div className={card}>
 <div className="flex justify-between"><h4 className="font-semibold text-ink">{index+1}. {stage.title}</h4><Badge>{stage.percent}%</Badge></div>
 <p className="mt-1 text-sm text-muted">{stage.detail}</p><div className="mt-3"><Bar value={stage.percent} tone={stage.percent===100?"bg-success":"bg-primary"}/></div>
 <ul className="mt-3 space-y-1 text-sm text-muted">{stage.milestones.map(m=><li key={m}>• {m}</li>)}</ul></div>}
