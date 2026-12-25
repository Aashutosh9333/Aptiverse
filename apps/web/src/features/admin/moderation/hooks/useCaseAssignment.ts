"use client";
import { useModerationStore } from "../store/moderation-ui.store";
export function useCaseAssignment() {
  const caseData = useModerationStore((s) => s.caseData); const assign = useModerationStore((s) => s.assign); return { moderator: caseData.assignedModerator, team: caseData.assignedTeam, collaborators: caseData.collaborators, assign };
}
