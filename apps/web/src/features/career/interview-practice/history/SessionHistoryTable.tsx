"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, EmptyState } from "../components/interview-ui";
import type { SessionRecord } from "../types/interview.types";

export function SessionHistoryTable({ sessions }: { sessions: SessionRecord[] }) {
  const { viewFeedback, setSessionDetail } = useInterviewStore();
  if (sessions.length === 0) return <EmptyState title="No sessions match" desc="Try clearing the search or type filter." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b border-border text-xs uppercase text-muted">
          <th className="py-2 pr-3">Session ID</th><th className="py-2 pr-3">Interview</th><th className="py-2 pr-3">Date</th>
          <th className="py-2 pr-3">Duration</th><th className="py-2 pr-3">Questions</th><th className="py-2 pr-3">Rating</th><th className="py-2 pr-3">Status</th><th className="py-2">Action</th>
        </tr></thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id} className="border-b border-border/60">
              <td className="py-3 pr-3 font-mono text-xs text-muted">{s.id}</td>
              <td className="py-3 pr-3 font-medium text-ink">{s.title}</td>
              <td className="py-3 pr-3 text-muted">{s.date}</td>
              <td className="py-3 pr-3 text-muted">{s.durationMin ? `${s.durationMin} min` : "—"}</td>
              <td className="py-3 pr-3 text-muted">{s.answered != null && s.questions ? `${s.answered}/${s.questions}` : s.questions || "—"}</td>
              <td className="py-3 pr-3 font-semibold text-ink">{s.rating ? `${s.rating}/100` : "Not Rated"}</td>
              <td className="py-3 pr-3"><Badge tone={s.status === "Completed" ? "success" : s.status === "Paused" ? "warning" : "pill"}>{s.status}</Badge></td>
              <td className="py-3"><span className="flex gap-3">
                <button className="font-medium text-primary" onClick={() => setSessionDetail(s.id)}>Details</button>
                <button className="font-medium text-primary" onClick={() => viewFeedback(s.id)}>{s.status === "Completed" ? "Feedback" : "Resume"}</button>
              </span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
