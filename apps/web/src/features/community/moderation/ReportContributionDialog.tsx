"use client";
import { useState } from "react";
import { Btn, DialogShell, FieldError, inputCls } from "../shared/components/community-ui";
import { useThreadActions } from "../hooks/useCommunity";
import { useCommunityStore } from "../store/community-ui.store";
import { reportContributionSchema } from "../validation/reply.schema";
const REASONS = [
  ["spam", "Spam or advertising"], ["harassment", "Harassment or abuse"],
  ["misinformation", "Misinformation"], ["off-topic", "Off-topic"], ["other", "Other"],
] as const;
export function ReportContributionDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const reportTarget = useCommunityStore((s) => s.reportTarget);
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  const [reason, setReason] = useState<string>("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  if (dialog !== "report" || !reportTarget) return null;
  return (
    <DialogShell title="Report contribution" onClose={() => set({ dialog: null })}>
      <p className="mb-3 text-sm text-muted">Reporting: <strong className="text-ink">{reportTarget.label}</strong>. Reports go to the moderation queue; a report is an allegation, not a finding.</p>
      <label className="block text-sm font-medium text-ink">Reason
        <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputCls} mt-1`}>
          {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label className="mt-3 block text-sm font-medium text-ink">Details
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} className={`${inputCls} mt-1`}
          placeholder="What should moderators look at?" />
      </label>
      <FieldError message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="primary" disabled={pending} onClick={async () => {
          const parsed = reportContributionSchema.safeParse({ reason, details: details || undefined });
          if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
          setPending(true);
          try {
            const res = await actions.report({
              kind: reportTarget.kind, id: reportTarget.id,
              reason, description: details.trim(),
            });
            if (res !== null) set({ dialog: null, reportTarget: null });
          } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
        }}>{pending ? "Submitting…" : "Submit Report"}</Btn>
      </div>
    </DialogShell>
  );
}
