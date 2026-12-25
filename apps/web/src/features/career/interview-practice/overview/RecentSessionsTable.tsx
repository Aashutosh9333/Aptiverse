"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, card } from "../components/interview-ui";

export function RecentSessionsTable() {
  const { history, viewFeedback, setTab, mode } = useInterviewStore();
  return (
    <section className={card}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Recent Interview Sessions</h2>
        <button className="text-sm font-medium text-primary" onClick={() => setTab("sessions")}>View All Sessions</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead><tr className="border-b border-border text-xs uppercase text-muted">
            <th className="py-2 pr-3">Session ID</th><th className="py-2 pr-3">Interview</th><th className="py-2 pr-3">Date</th>
            <th className="py-2 pr-3">Duration</th><th className="py-2 pr-3">Rating</th><th className="py-2 pr-3">Status</th><th className="py-2">Action</th>
          </tr></thead>
          <tbody>
            {history.length === 0 ? (
              <tr><td colSpan={7} className="py-6 text-center text-muted">
                {mode === "live" ? "No practice sessions yet — start your first mock interview above." : "No sessions yet."}
              </td></tr>
            ) : null}
            {history.slice(0, 5).map((s) => (
              <tr key={s.id} className="border-b border-border/60">
                <td className="py-3 pr-3 font-mono text-xs text-muted">{s.id}</td>
                <td className="py-3 pr-3 font-medium text-ink">{s.title}</td>
                <td className="py-3 pr-3 text-muted">{s.date}</td>
                <td className="py-3 pr-3 text-muted">{s.durationMin ? `${s.durationMin} min` : "—"}</td>
                <td className="py-3 pr-3 font-semibold text-ink">{s.rating ? `${s.rating}/100` : "Not Rated"}</td>
                <td className="py-3 pr-3"><Badge tone={s.status === "Completed" ? "success" : s.status === "Paused" ? "warning" : "pill"}>{s.status}</Badge></td>
                <td className="py-3"><button className="font-medium text-primary" onClick={() => viewFeedback(s.id)}>{s.status === "Completed" ? "View Feedback" : s.status === "Scheduled" ? "Start Session" : "Resume Session"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
