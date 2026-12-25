"use client";
import { Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseCollaborators() {
  const collaborators = useModerationStore((s) => s.caseData.collaborators);
  if (!collaborators.length) return <p className="text-sm text-muted">No collaborators yet. Collaborators get case access without owning the decision.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {collaborators.map((c) => <Badge key={c} tone="muted">{c}</Badge>)}
    </div>
  );
}
