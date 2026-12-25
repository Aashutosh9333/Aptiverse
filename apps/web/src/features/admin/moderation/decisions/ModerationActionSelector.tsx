"use client";
import type { ModerationAction } from "../types/moderationDecision.types";

export const ACTION_DESCRIPTIONS: Record<ModerationAction, string> = {
  "No Action": "No violation found or insufficient evidence. Case can be resolved.",
  "Request Information": "Ask for more information via a support ticket (not a decision).",
  "Educational Guidance": "Warning with guidance on the applicable policy.",
  "Request Correction": "Warning asking the owner to correct the content.",
  "Warning": "Formal warning recorded and notified; no restriction.",
  "Restrict Visibility": "Restrict the subject's feature/profile visibility (time-boxed).",
  "Remove Content": "Remove/hide the reported content. High-risk: MFA required, reversible.",
  "Pause Job Listing": "Pause the reported job listing. High-risk: MFA required, reversible.",
  "Temporary Account Restriction": "Time-boxed account suspension (recent auth; appealable).",
  "Account Suspension": "Permanent suspension — dual-control approval by a second admin.",
  "Escalation": "Escalate to a senior moderator/admin for decision.",
  "Decision Reversal": "Reverse a prior enforcement from the enforcement panel.",
};
export const ALL_ACTIONS = Object.keys(ACTION_DESCRIPTIONS) as ModerationAction[];

export function ModerationActionSelector({ value, onChange }: { value: ModerationAction; onChange: (a: ModerationAction) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Moderation action">
      {ALL_ACTIONS.map((action) => (
        <button key={action} type="button" role="radio" aria-checked={value === action} onClick={() => onChange(action)}
          className={`rounded-xl border p-3 text-left ${value === action ? "border-primary bg-pill/60" : "border-border hover:bg-surface-subtle"}`}>
          <span className="text-sm font-semibold text-ink">{action}</span>
          <span className="mt-0.5 block text-xs text-muted">{ACTION_DESCRIPTIONS[action]}</span>
        </button>
      ))}
    </div>
  );
}
