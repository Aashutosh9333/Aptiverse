"use client";
import { kpis } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function InterviewKPICards() {
  const { mode, analytics } = useInterviewStore();
  const liveKpis = analytics ? [
    { label: "Completed Sessions", value: String(analytics.completed), sub: `${analytics.started} started in total` },
    { label: "Categories Practiced", value: String(analytics.byCategory?.length ?? 0), sub: `${analytics.started} sessions started` },
    { label: "Average Practice Rating", value: analytics.averageScore != null ? `${Math.round(analytics.averageScore)}/100` : "—", sub: analytics.averageScore != null ? "Across evaluated sessions" : "No evaluated session yet" },
    { label: "Problems Solved", value: String(analytics.solved), sub: "Coding problems solved" },
    { label: "Code Submissions", value: String(analytics.submissions), sub: "Submitted for execution" },
  ] : [
    { label: "Completed Sessions", value: "—", sub: "Loading your analytics…" },
    { label: "Categories Practiced", value: "—", sub: "Loading your analytics…" },
    { label: "Average Practice Rating", value: "—", sub: "Loading your analytics…" },
    { label: "Problems Solved", value: "—", sub: "Loading your analytics…" },
    { label: "Code Submissions", value: "—", sub: "Loading your analytics…" },
  ];
  const items = mode === "live" ? liveKpis : kpis;
  return (
    <section className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5" aria-label="Practice summary">
      {items.map((k) => (
        <div key={k.label} className={card}>
          <p className="text-xs font-medium text-muted">{k.label}</p>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{k.value}</p>
          <p className="mt-1 text-xs text-muted">{k.sub}</p>
        </div>
      ))}
    </section>
  );
}
