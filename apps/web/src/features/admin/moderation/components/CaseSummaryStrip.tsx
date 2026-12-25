"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseSummaryStrip() {
  const reports = useModerationStore((s) => s.reports);
  const evidence = useModerationStore((s) => s.evidence);
  const caseData = useModerationStore((s) => s.caseData);
  const cells = [
    { label: "Reports", value: String(reports.length), sub: "Associated reports" },
    { label: "Evidence", value: String(evidence.length), sub: "Evidence records" },
    { label: "Case Age", value: "1h 27m", sub: "Since initial report" },
    { label: "Response Target", value: "2h 33m", sub: "remaining" },
    { label: "Assigned To", value: caseData.assignedModerator, sub: "Platform Administrator" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {cells.map((c) => (
        <div key={c.label} className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted">{c.label}</p>
          <p className="mt-1 font-display text-xl font-bold text-ink">{c.value}</p>
          <p className="text-xs text-muted">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
