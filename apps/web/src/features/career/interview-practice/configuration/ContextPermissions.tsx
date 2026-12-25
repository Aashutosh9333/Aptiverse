"use client";
import { useState } from "react";
import { sampleJobs, sampleProjects } from "../data/interview.mock";
import type { InterviewConfig } from "../types/interview.types";
import { input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function ContextPermissions({ config, onContext }: { config: InterviewConfig; onContext: (v: string) => void }) {
  const [useResume, setUseResume] = useState(true);
  const [usePortfolio, setUsePortfolio] = useState(true);
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return (
    <div className="space-y-2">
      <span className={label}>Context</span>
      <p className="text-sm text-muted">
        Resume/project/job context is not connected to practice sessions yet.
        Questions come from the server question bank for the chosen category;
        nothing is shared with employers.
      </p>
    </div>
  );
  if (config.type === "project") return (
    <div><label className={label} htmlFor="ctx-project">Project context</label>
      <select id="ctx-project" className={input} value={config.context || sampleProjects[0]} onChange={(e) => onContext(e.target.value)}>
        {sampleProjects.map((p) => <option key={p}>{p}</option>)}
      </select></div>
  );
  if (config.type === "job-specific") return (
    <div><label className={label} htmlFor="ctx-job">Target job</label>
      <select id="ctx-job" className={input} value={config.context || sampleJobs[0]} onChange={(e) => onContext(e.target.value)}>
        {sampleJobs.map((j) => <option key={j}>{j}</option>)}
      </select></div>
  );
  return (
    <div className="space-y-3">
      <span className={label}>Context permissions</span>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={useResume} onChange={(e) => setUseResume(e.target.checked)} className="h-4 w-4 accent-[var(--primary-filled)]" />Use my selected resume for questions</label>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={usePortfolio} onChange={(e) => setUsePortfolio(e.target.checked)} className="h-4 w-4 accent-[var(--primary-filled)]" />Use portfolio projects and engineering evidence</label>
      <p className="text-xs text-muted">Context is used only inside this practice session. Nothing is shared with employers.</p>
    </div>
  );
}
