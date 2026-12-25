"use client";
import { TriangleAlert } from "lucide-react";
import { useOperationsOverview } from "../hooks/useOperationsOverview";
import { useOperationsStore } from "../store/operations-ui.store";
import { Btn } from "./ops-ui";

export function OperationalAlert() {
  const dismissed = useOperationsStore((s) => s.alertDismissed);
  const dismiss = useOperationsStore((s) => s.dismissAlert);
  const setView = useOperationsStore((s) => s.setView);
  const { openCases, highPriority } = useOperationsOverview();
  if (dismissed || openCases.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-accent-purple/40 bg-pill px-4 py-3" role="alert">
      <TriangleAlert size={18} className="text-accent-purple" />
      <p className="flex-1 text-sm text-ink">
        {openCases.length} moderation cases require attention — {highPriority} high-priority cases are awaiting an initial review.
      </p>
      <Btn onClick={() => setView("moderation")}>View Moderation Queue</Btn>
      <button onClick={dismiss} className="text-sm font-medium text-muted hover:text-ink">Dismiss</button>
    </div>
  );
}
