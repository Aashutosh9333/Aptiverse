"use client";
import { Sparkles } from "lucide-react";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { btnGhost, btnPrimary, card } from "../components/interview-ui";

export function InterviewHero() {
  const { openWizard, startSession, mode, recommendations, aiStatus, practiceTypes } = useInterviewStore();
  const live = mode === "live";
  const rec = live ? recommendations[0] : undefined;
  const chips = live && practiceTypes.length
    ? practiceTypes.filter((t) => t.available !== false).slice(0, 5).map((t) => t.category.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
    : ["JavaScript", "React", "Node.js", "PostgreSQL", "System Design"];
  return (
    <section className={`${card} grid gap-6 lg:grid-cols-[1.6fr_1fr]`}>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Your Interview Preparation</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">Practice for your next engineering interview.</h2>
        <p className="mt-2 text-sm text-muted">Prepare for your Junior Full-Stack Developer career goal with realistic technical, coding and behavioral interview sessions.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {chips.map((t) => (
            <span key={t} className="rounded-full bg-pill px-3 py-1 text-xs font-medium text-primary-strong">{t}</span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button className={btnPrimary} onClick={() => startSession({ ...defaultConfig, type: "full-mock", mode: "Self-paced", durationMin: 45 })}>Start Mock Interview</button>
          <button className={btnGhost} onClick={() => openWizard()}>Customize Interview</button>
        </div>
      </div>
      <div className="rounded-2xl bg-pill/60 p-5">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-strong"><Sparkles size={14} />Recommended for you <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted">{live ? (aiStatus?.available ? "AI-assisted" : "Self-paced · AI unavailable") : "AI-assisted / Self-paced"}</span></p>
        <h3 className="mt-3 font-display text-lg font-bold text-ink">{rec?.title ?? "Full-Stack Developer Mock Interview"}</h3>
        <p className="text-sm text-muted">{rec?.explanation ?? "Intermediate · 45 minutes"}</p>
        <p className="mt-3 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">Format: Technical + Coding + Project Discussion</p>
        <button className={`${btnPrimary} mt-4 w-full`} onClick={() => startSession({ ...defaultConfig, type: "full-mock", mode: "Self-paced", durationMin: 45 })}>Start Session</button>
      </div>
    </section>
  );
}
