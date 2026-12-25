"use client";
import { useMemo } from "react";
import { validateSubmissionReadiness } from "../utils/validateSubmissionReadiness";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

export function useProjectSubmission(state: ProjectWorkspaceState) {
  const checks = state.checks ?? [];
  const readiness = useMemo(() => validateSubmissionReadiness(checks), [checks]);
  return {
    checks,
    readiness,
    checksPassed: readiness.passed,
    submission: state.ws?.submission ?? null,
    verified: state.ws?.progress.verified ?? false,
    archiveProject: async () => {
      await state.patchEnrollment({ status: "archived" });
      return "Project archived. Progress and notes are kept.";
    },
    restoreProject: async () => {
      await state.patchEnrollment({ status: "active" });
      return "Project restored to active.";
    },
  };
}
