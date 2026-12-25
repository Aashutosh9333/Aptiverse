"use client";
import { Btn } from "../components/moderation-ui";
import { useCaseAssignment } from "../hooks/useCaseAssignment";
import { useModerationStore } from "../store/moderation-ui.store";
export function CaseAssignment() {
  const { moderator, collaborators } = useCaseAssignment();
  const openDialog = useModerationStore((s) => s.openDialog);
  const addCollaborator = useModerationStore((s) => s.addCollaborator);
  return (
    <div>
      <p className="text-sm text-muted">Owner: <span className="font-medium text-ink">{moderator}</span></p>
      {collaborators.length ? <p className="mt-1 text-sm text-muted">Collaborators: {collaborators.join(", ")}</p> : null}
      <div className="mt-3 flex gap-2">
        <Btn onClick={() => openDialog("assign")}>Change Assignee</Btn>
        <Btn onClick={() => addCollaborator("Sarah Chen")}>Add Collaborator</Btn>
      </div>
    </div>
  );
}
