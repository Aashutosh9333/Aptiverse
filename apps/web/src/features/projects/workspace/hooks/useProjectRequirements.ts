"use client";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

export function useProjectRequirements(state: ProjectWorkspaceState) {
  return {
    functionalRequirements: state.functionalRequirements ?? [],
    nonFunctionalRequirements: state.nonFunctionalRequirements ?? [],
  };
}
