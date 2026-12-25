"use client";import {card,Badge} from "../components/career-ui";
export function DesignScenarioCard({title,level,focus,onOpen}:{title:string;level:string;focus:string;onOpen:()=>void}){return <button onClick={onOpen} className={card+" text-left hover:bg-surface-subtle"}>
 <span className="flex justify-between font-semibold text-ink">{title}<Badge>{level}</Badge></span>
 <span className="mt-1 block text-sm text-muted">{focus}</span></button>}
