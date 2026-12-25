"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../services/projects.api";

/** Enroll/start a project (duplicate-safe server-side). */
export function useProjectEnrollment() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (id: string) => projectsApi.enroll(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      void queryClient.invalidateQueries({ queryKey: ["my-projects"] });
      void queryClient.invalidateQueries({ queryKey: ["project-workspace"] });
    },
  });
  return { startProject: mutation.mutateAsync, starting: mutation.isPending };
}
