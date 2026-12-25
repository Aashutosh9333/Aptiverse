"use client";import {card} from "../components/career-ui";
import {useState} from "react";import {scenarios} from "../data/career.mock";
import {DesignScenarioCard} from "./DesignScenarioCard";import {ArchitecturePractice} from "./ArchitecturePractice";import {DesignReviewChecklist} from "./DesignReviewChecklist";
export function SystemDesignRoadmap(){const [sel,setSel]=useState(scenarios[0].title);
 return <section className="space-y-4"><div className={card}><h3 className="font-display text-lg font-bold text-ink">System Design Preparation · 35%</h3>
 <p className="text-sm text-muted">Architecture, databases, scalability and engineering trade-offs.</p></div>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{scenarios.map(s=><DesignScenarioCard key={s.title} {...s} onOpen={()=>setSel(s.title)}/>)}</div>
 <div className="grid gap-4 lg:grid-cols-2"><ArchitecturePractice scenario={sel}/><DesignReviewChecklist/></div></section>}
