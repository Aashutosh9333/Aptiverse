"use client";
import { useDiscussionRevisions } from "../../hooks/useDiscussionRevisions";
export function RevisionTimeline({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const revisions = useDiscussionRevisions();
  return (
    <ol className="space-y-2">
      {revisions.map((r) => (
        <li key={r.id}>
          <button onClick={() => onSelect(r.id)} aria-pressed={selected === r.id}
            className={`w-full rounded-xl border p-3 text-left ${selected === r.id ? "border-primary bg-pill" : "border-border bg-surface hover:bg-surface-subtle"}`}>
            <p className="text-sm font-semibold text-ink">{r.targetLabel} · {r.summary}</p>
            <p className="text-xs text-muted">{r.authorName} · {r.ago}</p>
          </button>
        </li>
      ))}
    </ol>
  );
}
