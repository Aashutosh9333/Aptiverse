"use client";
import { useState } from "react";
import { card, input, label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function RequirementsPanel() {
  const mode = useInterviewStore((s) => s.mode);
  const live = mode === "live";
  const [functional, setFunctional] = useState(live ? "" : "Browse courses, enroll, track lesson progress, submit projects, search");
  const [nonFunctional, setNonFunctional] = useState(live ? "" : "p95 < 200ms reads, 99.9% availability, strong consistency for progress writes");
  const [estimates, setEstimates] = useState(live ? "" : "100k DAU × ~50 req/day ≈ 58 req/s average, ~5x peak");
  return (
    <section className={`${card} space-y-4`}>
      <h4 className="font-display font-bold text-ink">Requirements &amp; estimates</h4>
      {live ? <p className="text-xs text-muted">Scratch space for this question — copy the key points into your design notes below so they are saved and evaluated.</p> : null}
      <div><label className={label} htmlFor="req-f">Functional requirements</label><textarea id="req-f" rows={2} className={input} value={functional} onChange={(e) => setFunctional(e.target.value)} /></div>
      <div><label className={label} htmlFor="req-nf">Non-functional requirements</label><textarea id="req-nf" rows={2} className={input} value={nonFunctional} onChange={(e) => setNonFunctional(e.target.value)} /></div>
      <div><label className={label} htmlFor="req-est">Back-of-envelope estimates</label><textarea id="req-est" rows={2} className={input} value={estimates} onChange={(e) => setEstimates(e.target.value)} /></div>
    </section>
  );
}
