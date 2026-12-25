"use client";
import { useResumeStore } from "../store/resume-editor.store";
/** Demo-mode local checklist. Signed in, analysis comes from
 *  POST /resumes/:id/analyze (store.analysis) — see ResumeAnalysisDrawer. */
export function useResumeAnalysis() {
  const r = useResumeStore((s) => s.resume);
  const analysis = useResumeStore((s) => s.analysis);
  const checks = [
    { label: "Contact email present", ok: r.email.includes("@") },
    { label: "Summary 40+ characters", ok: r.summary.length >= 40 },
    { label: "Skills listed", ok: r.skills.split(",").filter(Boolean).length >= 5 },
    { label: "Projects documented", ok: r.projects.length > 30 },
    { label: "Links present", ok: r.links.length > 5 },
    { label: "Target job tailored", ok: r.targetJob.length > 2 },
  ];
  return {
    checks, analysis,
    score: analysis?.ats.score ??
      Math.round((checks.filter((c) => c.ok).length / checks.length) * 100),
  };
}
