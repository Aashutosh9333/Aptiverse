"use client";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

export function useProjectRepository(state: ProjectWorkspaceState) {
  return {
    repository: state.repository,
    connectRepository: async (value: string) => {
      const url = value.startsWith("http")
        ? value
        : `https://github.com/${value.replace(/^\//, "")}`;
      await state.connectRepository(url);
      return "Repository connection saved.";
    },
    syncRepository: () =>
      "Repository statistics are not synced — no GitHub integration is connected. Your saved URL is up to date.",
  };
}
