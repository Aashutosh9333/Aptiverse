"use client";import {card} from "../components/career-ui";
import {usePracticeProgress} from "../hooks/usePracticeProgress";
export function PracticeHistory(){const{questions,problems}=usePracticeProgress();
 return <section className={card}><h4 className="font-semibold text-ink">Practice History</h4>
 <p className="mt-1 text-sm text-muted">{questions.filter(q=>q.attempted).length} questions attempted · {problems.filter(p=>p.status==="Solved").length} sample problems solved · 12 interview sessions completed (sample).</p></section>}
