"use client";
import { useState } from "react";
import { sampleJobs } from "../data/interview.mock";
import { Badge, card, input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function JobRequirementsPanel() {
  const [job, setJob] = useState(sampleJobs[0]);
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return (
    <section className={card}>
      <p className={label}>Job context</p>
      <p className="text-sm text-muted">Context-linked questions are not connected yet — this session uses server questions for its category. Answer from your real experience; nothing is shared with employers.</p>
    </section>
  );
  return (
    <section className={card}>
      <label className={label} htmlFor="job-context">Target job</label>
      <select id="job-context" className={input} value={job} onChange={(e) => setJob(e.target.value)}>
        {sampleJobs.map((j) => <option key={j}>{j}</option>)}
      </select>
      <p className="mt-3 flex flex-wrap gap-2"><Badge>React</Badge><Badge>TypeScript</Badge><Badge>Node.js</Badge><Badge>PostgreSQL</Badge><Badge tone="warning">Express — gap to practise</Badge></p>
      <p className="mt-2 text-sm text-muted">Practice is weighted toward this job&apos;s published requirements and your documented gaps.</p>
    </section>
  );
}
