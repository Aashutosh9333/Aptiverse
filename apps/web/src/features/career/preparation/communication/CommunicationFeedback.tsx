"use client";import {card} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function CommunicationFeedback(){const intro=usePrep(s=>s.intro);const words=intro.trim().split(/\s+/).length;
 const tips=[words>40?"Length looks interview-ready.":"Add one project example to your introduction.","Name your stack early: React, TypeScript, Node.js, PostgreSQL.","End with what you are looking for next."];
 return <section className={card}><h4 className="font-semibold text-ink">Communication Feedback</h4>
 <ul className="mt-1 space-y-1 text-sm text-muted">{tips.map(t=><li key={t}>• {t}</li>)}</ul></section>}
