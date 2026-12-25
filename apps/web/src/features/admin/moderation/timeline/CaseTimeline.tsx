"use client";
import { useState } from "react";
import { Card } from "../components/moderation-ui";
import { CaseTimelineEvent } from "./CaseTimelineEvent";
import { TimelineFilters } from "./TimelineFilters";
import { formatCaseTimeline } from "../utils/formatCaseTimeline";
import { useCaseTimeline } from "../hooks/useCaseTimeline";
export function CaseTimeline({ compact }: { compact?: boolean }) {
  const events = useCaseTimeline();
  const [kind, setKind] = useState("All");
  const visible = formatCaseTimeline(events, compact ? "All" : kind);
  return (
    <Card title="Case Timeline" action={!compact ? <TimelineFilters value={kind} onChange={setKind} /> : undefined}>
      {visible.length === 0 ? <p className="text-sm text-muted">No events of this type yet.</p> : (
        <ol className="space-y-3.5">{visible.map((e) => <CaseTimelineEvent key={e.id} event={e} />)}</ol>
      )}
    </Card>
  );
}
