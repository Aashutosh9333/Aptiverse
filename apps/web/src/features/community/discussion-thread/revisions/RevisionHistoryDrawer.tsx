"use client";
import { useState } from "react";
import { Btn, DrawerShell } from "../../shared/components/community-ui";
import { useDiscussionRevisionsState } from "../../hooks/useDiscussionRevisions";
import { useCommunityStore } from "../../store/community-ui.store";
import { RevisionComparison } from "./RevisionComparison";
import { RevisionTimeline } from "./RevisionTimeline";
export function RevisionHistoryDrawer() {
  const drawer = useCommunityStore((s) => s.drawer);
  const set = useCommunityStore((s) => s.set);
  const [selected, setSelected] = useState<string | null>(null);
  const history = useDiscussionRevisionsState();
  if (drawer !== "revisions") return null;
  return (
    <DrawerShell title="Revision History" onClose={() => set({ drawer: null })}>
      <p className="mb-4 text-sm text-muted">Edit history preserves content accountability.</p>
      {history.isLoading ? <p className="text-sm text-muted">Loading revisions…</p>
        : history.error ? (
          <div>
            <p className="text-sm text-error-strong">Could not load revision history.</p>
            <Btn className="mt-2" onClick={() => void history.refetch()}>Retry</Btn>
          </div>
        ) : history.revisions.length === 0
          ? <p className="text-sm text-muted">No revisions yet — this discussion has not been edited.</p>
          : (
            <>
              <RevisionTimeline selected={selected} onSelect={setSelected} />
              <h3 className="mb-2 mt-5 font-display text-base font-bold text-ink">Comparison</h3>
              <RevisionComparison revisionId={selected} />
            </>
          )}
    </DrawerShell>
  );
}
