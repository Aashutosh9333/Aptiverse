"use client";
import { useState } from "react";
import { input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function ComplexityDiscussion() {
  const { session, setAnswer } = useInterviewStore();
  const [local, setLocal] = useState("");
  const qid = session?.questions[session.index]?.id;
  const live = Boolean(session?.live && qid);
  const text = live ? (session?.answers[qid!] ?? "") : local;
  const setText = (v: string) => { if (live) setAnswer(qid!, v); else setLocal(v); };
  return (
    <div>
      <label className={label} htmlFor="complexity">Explain your complexity &amp; trade-offs</label>
      <textarea id="complexity" rows={3} className={input} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Time O(n) with a hash map for complements; space O(n). Brute force is O(n²) time, O(1) space…" />
      <p className="mt-1 text-xs text-muted">{text.trim().length >= 40 ? "Good — interviewers want the why, not just the Big-O." : `Aim for 2–3 sentences: time, space, and the brute-force comparison.${live ? " Autosaved with your session." : ""}`}</p>
    </div>
  );
}
