import type { ModerationAction } from "../types/moderationDecision.types";
export function NotificationPreview({ action }: { action: ModerationAction }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-border p-3.5 text-sm">
        <p className="font-semibold text-ink">To reporters</p>
        <p className="mt-1 text-muted">
          Thank you for your report. We reviewed the listing against our recruitment policies and recorded
          the following outcome: <span className="font-medium text-ink">{action}</span>. Details of the
          investigation remain confidential.
        </p>
      </div>
      <div className="rounded-xl border border-border p-3.5 text-sm">
        <p className="font-semibold text-ink">To the organization</p>
        <p className="mt-1 text-muted">
          Following a review of reports about JOB-2026-118, Aptiverse recorded: <span className="font-medium text-ink">{action}</span>.
          You may appeal this decision with supporting evidence from your hiring workspace.
        </p>
      </div>
      <p className="text-xs text-muted sm:col-span-2">Internal notes and reporter identities are excluded from both notifications.</p>
    </div>
  );
}
