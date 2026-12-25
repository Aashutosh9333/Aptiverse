"use client";
import { useState } from "react";
import { Badge, card, input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function ResumeContextSelector() {
  const [resume, setResume] = useState("Aashutosh_Naikvade_Resume_1Page_ATS.pdf (sample)");
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return (
    <section className={card}>
      <p className={label}>Resume context</p>
      <p className="text-sm text-muted">Context-linked questions are not connected yet — this session uses server questions for its category. Answer from your real experience; nothing is shared with employers.</p>
    </section>
  );
  return (
    <section className={card}>
      <label className={label} htmlFor="resume-context">Selected resume</label>
      <select id="resume-context" className={input} value={resume} onChange={(e) => setResume(e.target.value)}>
        <option>Aashutosh_Naikvade_Resume_1Page_ATS.pdf (sample)</option>
        <option>Full-Stack Developer Resume v2 (sample)</option>
      </select>
      <p className="mt-3 flex flex-wrap gap-2"><Badge>FarmWork</Badge><Badge>DEVNOTES</Badge><Badge>MERN internship</Badge><Badge>BE E&amp;TC 2024</Badge></p>
      <p className="mt-2 text-sm text-muted">Questions are generated from the experience and skills on this resume (simulated in demo).</p>
    </section>
  );
}
