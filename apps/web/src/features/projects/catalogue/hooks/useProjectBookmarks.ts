"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../services/projects.api";
import { useProjectsUiStore } from "../store/projects-ui.store";
import type { Project } from "../types/projects.types";

/**
 * Saved projects: server-backed when signed in; guest saves persist on
 * this device only (labelled in the UI).
 */
export function useProjectBookmarks(signedIn: boolean) {
  const queryClient = useQueryClient();
  const guestSavedIds = useProjectsUiStore((s) => s.guestSavedIds);
  const toggleGuestSaved = useProjectsUiStore((s) => s.toggleGuestSaved);

  const saveMutation = useMutation({
    mutationFn: (project: Project) =>
      project.saved ? projectsApi.unsave(project.id) : projectsApi.save(project.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const isSaved = (project: Project) =>
    signedIn ? project.saved : guestSavedIds.includes(project.id);
  const toggleSaved = (project: Project) => {
    if (signedIn) saveMutation.mutate(project);
    else toggleGuestSaved(project.id);
  };
  return { isSaved, toggleSaved, guestSavedIds };
}
