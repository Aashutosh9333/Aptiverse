"use client";
import { Card } from "../components/moderation-ui";
import { EnforcementStatus } from "./EnforcementStatus";
import { EnforcementReversal } from "./EnforcementReversal";
import { useModerationStore } from "../store/moderation-ui.store";
export function EnforcementActionDetails() {
  const enforcement = useModerationStore((s) => s.enforcement);
  const openDialog = useModerationStore((s) => s.openDialog);
  return (
    <Card title="Enforcement Actions" action={<button className="text-sm font-semibold text-primary-strong hover:underline" onClick={() => openDialog("restriction")}>Temporary Restriction</button>}>
      {enforcement.length === 0 ? (
        <p className="text-sm text-muted">No enforcement applied. The reported listing remains published while investigating.</p>
      ) : (
        <ul className="space-y-3">
          {enforcement.map((e) => (
            <li key={e.id} className="rounded-xl border border-border p-3.5 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{e.action}</span><EnforcementStatus enforcement={e} />
              </p>
              <p className="mt-1 text-muted">
                {e.target} · Scope: {e.scope}{e.durationDays ? ` · ${e.durationDays} days` : ""} · Applied {e.appliedAt} by {e.appliedBy}
              </p>
              {e.reversalReason ? <p className="mt-1 text-ink">Reversed: {e.reversalReason}</p> : null}
              {e.status === "Active" ? <div className="mt-2"><EnforcementReversal enforcementId={e.id} /></div> : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
