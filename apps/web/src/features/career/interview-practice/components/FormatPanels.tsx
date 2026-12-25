"use client";
import { templates } from "../data/interview.mock";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { categoryForType } from "../services/interview.adapters";
import type { InterviewType } from "../types/interview.types";
import { btnGhost, btnPrimary, card } from "./interview-ui";
import { InterviewTypeGrid } from "../overview/InterviewTypeGrid";
import { RecommendedInterviews } from "../overview/RecommendedInterviews";
import { ContinueSessionCard } from "../overview/ContinueSessionCard";
import { SessionRecovery } from "../session/SessionRecovery";

const copy: Record<string, { title: string; desc: string; bullets: string[] }> = {
  coding: { title: "Coding Interviews", desc: "Solve array, string and algorithm problems in Monaco with sample tests and complexity discussion.", bullets: ["Two pointers & sliding window", "Hash maps and frequency counting", "Explain time/space trade-offs out loud"] },
  "system-design": { title: "System Design Interviews", desc: "Requirements, estimates, architecture canvas and trade-off discussion for scalable systems.", bullets: ["API and data-model design", "Caching and read scaling", "Bottlenecks and failure modes"] },
  behavioral: { title: "Behavioral Interviews", desc: "Prepare STAR stories for teamwork, conflict, ownership and difficult bugs.", bullets: ["Situation, Task, Action, Result", "Quantify outcomes", "Keep stories under 2 minutes"] },
};

export function MockPanel() {
  return (
    <div className="space-y-6">
      <InterviewTypeGrid />
      <RecommendedInterviews />
      <div className="grid gap-6 lg:grid-cols-2"><ContinueSessionCard /><SessionRecovery /></div>
    </div>
  );
}

export function FormatPanel({ type }: { type: InterviewType }) {
  const { startSession, openWizard, mode, liveTemplates, practiceTypes, executionStatus, problems } = useInterviewStore();
  const live = mode === "live";
  const template = live
    ? liveTemplates.find((t) => t.type === type)
    : templates.find((t) => t.type === type);
  const typeInfo = live
    ? practiceTypes.find((t) => t.category === categoryForType[type])
    : undefined;
  const c = copy[type];
  if (!c) return null;
  const unavailable = live && typeInfo && typeInfo.available === false;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <section className={card}>
        <h2 className="font-display text-xl font-bold text-ink">{c.title}</h2>
        <p className="mt-2 text-sm text-muted">{live && template?.description ? template.description : c.desc}</p>
        <ul className="mt-4 list-inside list-disc space-y-1.5 text-sm text-ink">
          {c.bullets.map((b) => <li key={b}>{b}</li>)}
        </ul>
        {live && type === "coding" ? (
          <p className="mt-4 rounded-[10px] bg-surface-subtle px-3 py-2 text-sm text-muted">
            {problems.length} coding problem{problems.length === 1 ? "" : "s"} available.{" "}
            {executionStatus?.available
              ? `Code execution: ${executionStatus.label ?? executionStatus.provider ?? "available"}.`
              : `Code execution is unavailable${executionStatus?.label ? ` — ${executionStatus.label}` : ""}. You can still write and save code; run/submit will report EXECUTION_UNAVAILABLE instead of results.`}
          </p>
        ) : null}
        {unavailable ? (
          <p className="mt-4 rounded-[10px] bg-warning-soft px-3 py-2 text-sm text-warning-strong">
            This format is currently unavailable{typeInfo?.note ? `: ${typeInfo.note}` : "."}
          </p>
        ) : null}
        {live && !template && !unavailable ? (
          <p className="mt-4 text-sm text-muted">No server template for this format yet — starting creates a session by category.</p>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <button className={btnPrimary} disabled={Boolean(unavailable)}
            onClick={() => startSession({
              ...defaultConfig, type, mode: "Self-paced",
              durationMin: template?.durationMin ?? defaultConfig.durationMin,
              templateId: template?.id, category: template?.category,
              difficulty: template?.difficulty ?? defaultConfig.difficulty,
            })}>
            {template?.action ?? "Start Practice"}
          </button>
          <button className={btnGhost} onClick={() => openWizard(type)}>Customize Session</button>
        </div>
      </section>
      <ContinueSessionCard />
    </div>
  );
}
