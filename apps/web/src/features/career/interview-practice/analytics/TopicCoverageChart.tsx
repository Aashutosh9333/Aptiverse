"use client";
import { topicCoverage } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryLabel } from "../services/interview.adapters";
import { card, ProgressBar } from "../components/interview-ui";

export function TopicCoverageChart() {
  const { mode, analytics } = useInterviewStore();
  const live = mode === "live";
  const rows = live
    ? (analytics?.byCategory ?? []).map((c) => ({
        topic: categoryLabel(c.category), practiced: c.sessions,
        avg: c.averageScore != null ? Math.round(c.averageScore) : null,
      }))
    : topicCoverage.map((t) => ({ ...t, avg: t.avg as number | null }));
  return (
    <section className={`${card} space-y-3`}>
      <h3 className="font-display font-bold text-ink">{live ? "Category coverage & average rating" : "Topic coverage & average rating"}</h3>
      {live && rows.length === 0 ? (
        <p className="text-sm text-muted">No category data yet — complete a session to see coverage by category.</p>
      ) : rows.map((t) => (
        <div key={t.topic}>
          <p className="mb-1 flex justify-between text-sm">
            <span className="text-ink">{t.topic}</span>
            <span className="text-muted">{t.practiced} {live ? "sessions" : "questions"}{t.avg != null ? ` · avg ${t.avg}/100` : " · not rated yet"}</span>
          </p>
          <ProgressBar value={t.avg ?? 0} />
        </div>
      ))}
      <p className="text-xs text-muted">Coverage shows practice volume, not certified skill.</p>
    </section>
  );
}
