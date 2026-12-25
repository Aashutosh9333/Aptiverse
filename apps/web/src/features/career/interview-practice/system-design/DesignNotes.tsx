"use client";
import { useState } from "react";
import { input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function DesignNotes() {
  const { session, setAnswer } = useInterviewStore();
  const [local, setLocal] = useState("Stateless API behind load balancer. PostgreSQL primary with read replica for catalogue reads. Redis cache for course listings (TTL 5m).");
  const qid = session?.questions[session.index]?.id;
  const live = Boolean(session?.live && qid);
  const notes = live ? (session?.answers[qid!] ?? "") : local;
  const setNotes = (v: string) => { if (live) setAnswer(qid!, v); else setLocal(v); };
  return (
    <div>
      <label className={label} htmlFor="design-notes">Design notes{live ? " (autosaved as your answer)" : ""}</label>
      <textarea id="design-notes" rows={4} className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
    </div>
  );
}
