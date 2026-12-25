"use client";
import { Info } from "lucide-react";
import { useModerationStore } from "../store/moderation-ui.store";
export function InvestigationBanner() {
  const status = useModerationStore((s) => s.caseData.status);
  const text =
    status === "Resolved" ? "This case is resolved. The decision, notifications and audit history are recorded below; the case can be reopened if new evidence arrives."
    : status === "Decision Recorded" ? "A decision has been recorded for this case. Enforcement and appeal handling are tracked in the Decision and Appeals tabs."
    : status === "Pending Approval" ? "A high-impact decision is recorded and awaiting independent approval before any enforcement is applied."
    : status === "Merged" ? "Duplicate reports are linked into the surviving case; history is never destructively merged."
    : "Investigation in progress — this case contains unverified reports. Review the available evidence and applicable platform policies before making a decision. Nothing is enforced until a decision is recorded; report volume alone never auto-enforces.";
  return (
    <div className="flex gap-2.5 rounded-2xl border border-border bg-pill/60 p-4 text-sm text-ink">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong" />
      <p>{text}</p>
    </div>
  );
}
