"use client";
import { useState } from "react";
import { sampleProjects } from "../data/interview.mock";
import { Badge, card, input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function ProjectContextPanel() {
  const [project, setProject] = useState(sampleProjects[0]);
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return (
    <section className={card}>
      <p className={label}>Project context</p>
      <p className="text-sm text-muted">Context-linked questions are not connected yet — this session uses server questions for its category. Answer from your real experience; nothing is shared with employers.</p>
    </section>
  );
  return (
    <section className={card}>
      <label className={label} htmlFor="project-context">Project under discussion</label>
      <select id="project-context" className={input} value={project} onChange={(e) => setProject(e.target.value)}>
        {sampleProjects.map((p) => <option key={p}>{p}</option>)}
      </select>
      <p className="mt-3 flex flex-wrap gap-2"><Badge>React</Badge><Badge>Node.js</Badge><Badge>PostgreSQL</Badge><Badge tone="success">Review-backed evidence linked</Badge></p>
      <p className="mt-2 text-sm text-muted">Questions probe architecture, data model, trade-offs and what you would change at scale.</p>
    </section>
  );
}
