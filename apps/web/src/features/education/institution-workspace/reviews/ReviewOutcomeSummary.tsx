"use client";
import { Card } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function ReviewOutcomeSummary() {
  const reviews = useInstitutionStore((s) => s.reviews);
  const counts = { awaiting: reviews.filter((r) => r.status === "Awaiting review").length, accepted: reviews.filter((r) => r.status === "Accepted").length, changes: reviews.filter((r) => r.status === "Changes requested").length };
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Review Outcomes</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        {[["Awaiting review", counts.awaiting], ["Accepted", counts.accepted], ["Changes requested", counts.changes]].map(([label, v]) => (
          <div key={label as string} className="rounded-xl bg-surface-subtle p-3"><p className="font-display text-2xl font-bold text-ink">{v}</p><p className="text-xs text-muted">{label}</p></div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Accepted reviews create review-backed engineering evidence. No acceptance-rate leaderboard is shown.</p>
    </Card>
  );
}
