"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, btnPrimary, Drawer } from "../components/interview-ui";

export function SessionDetailDrawer() {
  const { sessionDetailId, setSessionDetail, history, viewFeedback, mode } = useInterviewStore();
  const s = history.find((x) => x.id === sessionDetailId);
  if (!s) return null;
  const rows: [string, string][] = [
    ["Session ID", s.id], ["Interview", s.title], ["Type", s.type], ["Date", s.date],
    ["Duration", s.durationMin ? `${s.durationMin} minutes` : "—"], ["Questions", s.answered != null && s.questions ? `${s.answered} of ${s.questions} answered` : String(s.questions || "—")],
    ["Practice rating", s.rating ? `${s.rating}/100` : "Not rated"], ["Status", s.status],
  ];
  return (
    <Drawer title="Session details" onClose={() => setSessionDetail(null)}>
      <dl className="space-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2">
            <dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {mode === "demo" ? <p className="mt-4"><Badge tone="warning">Sample session record</Badge></p> : null}
      <button className={`${btnPrimary} mt-4 w-full`} onClick={() => viewFeedback(s.id)}>{s.status === "Completed" ? "View Feedback Report" : "Resume Session"}</button>
    </Drawer>
  );
}
