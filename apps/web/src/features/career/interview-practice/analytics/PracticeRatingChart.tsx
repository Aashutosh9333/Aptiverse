"use client";
import { ratingTrend } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function PracticeRatingChart({ compact = false }: { compact?: boolean }) {
  const { mode, history, analytics } = useInterviewStore();
  const live = mode === "live";
  const rated = live
    ? [...history].filter((s) => s.rating != null).reverse()
    : [];
  const points = live
    ? rated.map((s) => ({ label: s.date, value: s.rating as number }))
    : ratingTrend;
  const average = live
    ? (analytics?.averageScore != null ? Math.round(analytics.averageScore) : null)
    : 76;
  const latest = points.length ? points[points.length - 1].value : null;
  const w = 640, h = 200, pad = 34;
  const pts = points.map((p, i) => [
    pad + (points.length > 1 ? (i * (w - pad * 2)) / (points.length - 1) : (w - pad * 2) / 2),
    h - pad - ((Math.max(50, Math.min(100, p.value)) - 50) / 50) * (h - pad * 2),
  ] as const);
  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-ink">Interview Practice Performance</h3>
          <p className="text-xs text-muted">{live ? "Evaluated sessions from your account" : "Last 30 Days · Rubric-rated sessions"}</p>
        </div>
        <p className="text-sm text-muted">
          Average <strong className="text-ink">{average != null ? `${average}/100` : "—"}</strong>
          {" · "}Latest <strong className="text-ink">{latest != null ? `${latest}/100` : "—"}</strong>
        </p>
      </div>
      {live && points.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No evaluated sessions yet — your rating trend will appear after your first submitted session is evaluated.</p>
      ) : (
        <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full" role="img" aria-label={`Practice rating trend${points.length ? ` from ${points[0].value} to ${latest}` : ""}`}>
          {[60, 70, 80, 90].map((v) => {
            const y = h - pad - ((v - 50) / 50) * (h - pad * 2);
            return <g key={v}><line x1={pad} x2={w - pad} y1={y} y2={y} stroke="var(--border)" /><text x={4} y={y + 4} fontSize="11" fill="var(--muted)">{v}</text></g>;
          })}
          {pts.length > 1 ? <polyline fill="none" stroke="var(--primary-filled)" strokeWidth="2.5" points={pts.map((p) => p.join(",")).join(" ")} /> : null}
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="var(--surface)" stroke="var(--primary-filled)" strokeWidth="2" />)}
          {points.length ? <text x={pad} y={h - 8} fontSize="11" fill="var(--muted)">{points[0].label} ({points[0].value})</text> : null}
          {points.length > 1 ? <text x={w - pad - 90} y={h - 8} fontSize="11" fill="var(--muted)">{points[points.length - 1].label} ({latest})</text> : null}
        </svg>
      )}
      {!compact ? (
        <p className="text-xs text-muted">
          {live ? "Ratings come from server evaluations of your submitted sessions. They are not hiring predictions."
            : "Demonstration data using comparable practice rubrics. Ratings are not hiring predictions."}
        </p>
      ) : null}
    </section>
  );
}
