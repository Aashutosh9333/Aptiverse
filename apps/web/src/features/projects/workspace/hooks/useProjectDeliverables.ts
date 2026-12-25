"use client";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

export function useProjectDeliverables(state: ProjectWorkspaceState) {
  const deliverables = state.ws?.items.deliverable ?? [];
  return {
    deliverables,
    addDeliverable: (value: string) => {
      const isUrl = /^https?:\/\//.test(value);
      return state.createItem({
        kind: "deliverable",
        title: isUrl ? value : value,
        url: isUrl ? value : null,
        status: "done",
      });
    },
  };
}
