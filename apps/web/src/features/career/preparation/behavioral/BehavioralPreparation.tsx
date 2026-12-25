"use client";import {behavioral} from "../data/career.mock";import {BehavioralQuestionCard} from "./BehavioralQuestionCard";import {card} from "../components/career-ui";
export function BehavioralPreparation(){return <section className="space-y-3"><div className={card}>
 <h3 className="font-display text-lg font-bold text-ink">Behavioral Preparation</h3>
 <p className="text-sm text-muted">Prepare STAR stories before mock interviews (P40 simulates the conversation).</p></div>
 {behavioral.map(q=><BehavioralQuestionCard key={q} question={q}/>)}</section>}
