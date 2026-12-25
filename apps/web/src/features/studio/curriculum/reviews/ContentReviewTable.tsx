"use client";
import { useContentReviews } from "../hooks/useContentReviews";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ContentReviewTable() {
  const { reviews, selected } = useContentReviews();
  const s = useCurriculumStore();
  const tone = { Pending: "bg-pill text-accent-purple", Approved: "bg-success-soft text-success-strong", "Changes Requested": "bg-error-soft text-error-strong" } as const;
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full sm:min-w-[560px] text-left">
        <thead><tr className="text-xs font-semibold text-muted">
          <th className="px-4 py-3">Content</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Reviewer</th><th className="px-4 py-3">Status</th>
        </tr></thead>
        <tbody>
          {reviews.map((r) => (
            <tr key={r.id} onClick={() => s.set({ selectedReviewId: r.id })}
              className={`cursor-pointer border-t border-border ${selected?.id === r.id ? "bg-pill/50" : "hover:bg-surface-subtle"}`}>
              <td className="px-4 py-3"><p className="font-display text-sm font-bold text-ink">{r.title}</p><p className="text-xs text-muted">{r.id} · {r.kind} · {r.pathId}</p></td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-muted">{r.submittedBy}<br />{r.submitted}</td>
              <td className="px-4 py-3 text-sm text-muted">{r.reviewer}</td>
              <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${tone[r.status]}`}>{r.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
