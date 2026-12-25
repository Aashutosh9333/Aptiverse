"use client";import {card} from "../components/career-ui";
import {DSATopicProgress} from "./DSATopicProgress";import {ProblemList} from "./ProblemList";import {RevisionQueue} from "./RevisionQueue";
export function DSATracker(){return <section className={card}><h3 className="font-display text-lg font-bold text-ink">DSA Practice Tracker · 48/100</h3>
 <p className="text-sm text-muted">Sample subset shown; click a status to advance Todo → Attempted → Solved.</p>
 <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]"><div className="space-y-4"><DSATopicProgress/><RevisionQueue/></div><ProblemList/></div></section>}
