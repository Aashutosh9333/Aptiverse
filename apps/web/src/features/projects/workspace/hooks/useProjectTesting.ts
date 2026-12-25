"use client";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

export function useProjectTesting(state: ProjectWorkspaceState) {
  const testCases = state.ws?.items.test_case ?? [];
  return {
    testCases,
    addTestCase: (title: string) =>
      state.createItem({ kind: "test_case", title, status: "open" }),
    toggleTestCase: (id: string, status: string) =>
      state.patchItem({
        itemId: id,
        body: { status: status === "passed" ? "open" : "passed" },
      }),
  };
}
