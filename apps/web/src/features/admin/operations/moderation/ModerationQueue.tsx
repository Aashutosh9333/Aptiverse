"use client";
import { useState } from "react";
import { Card, SampleNote } from "../components/ops-ui";
import { useModerationQueue } from "../hooks/useModerationQueue";
import type { ModerationCase } from "../types/operations.types";
import { CaseAssignmentDialog } from "./CaseAssignmentDialog";
import { ModerationFilters } from "./ModerationFilters";
import { ModerationTable } from "./ModerationTable";

/** State P30-J: moderation queue. Detailed investigation lives in P31. */
export function ModerationQueue() {
  const { cases, counts, query, setQuery, priority, setPriority, status, setStatus } = useModerationQueue();
  const [assigning, setAssigning] = useState<ModerationCase | null>(null);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Moderation Queue</h2>
        <p className="mt-1 text-sm text-muted">
          {counts.open} open cases · {counts.high} high · {counts.medium} medium · {counts.low} low (bounded page).
          Open a case to investigate in the P31 Moderation Case workspace.
        </p>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4">
          <ModerationFilters query={query} setQuery={setQuery} priority={priority} setPriority={setPriority} status={status} setStatus={setStatus} />
        </div>
        <ModerationTable cases={cases} onAssign={setAssigning} />
      </Card>
      {assigning ? <CaseAssignmentDialog item={assigning} onClose={() => setAssigning(null)} /> : null}
    </div>
  );
}
