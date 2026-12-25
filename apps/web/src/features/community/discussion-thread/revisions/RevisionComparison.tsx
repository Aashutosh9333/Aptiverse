"use client";
import { useDiscussionRevisions } from "../../hooks/useDiscussionRevisions";
export function RevisionComparison({ revisionId }: { revisionId: string | null }) {
  const revisions = useDiscussionRevisions();
  const rev = revisions.find((r) => r.id === revisionId) ?? revisions[0];
  if (!rev) return <p className="text-sm text-muted">No revisions yet.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-error-soft p-3">
        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-error-strong">Before</h4>
        <p className="text-sm text-ink">{rev.before}</p>
      </div>
      <div className="rounded-xl bg-success-soft p-3">
        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-success-strong">After</h4>
        <p className="text-sm text-ink">{rev.after}</p>
      </div>
    </div>
  );
}
