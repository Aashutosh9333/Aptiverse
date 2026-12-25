"use client";
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { projectsApi, toActiveProject, toProject } from "../services/projects.api";

/** Server state for P15: catalogue, facets, my projects (TanStack Query). */
export function useProjects(params: URLSearchParams, tab: string) {
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: 60_000,
  });
  const signedIn = Boolean(me.data?.user);
  const personalTab = ["mine", "saved", "completed"].includes(tab);

  // Guest "Saved" filters the public catalogue by on-device saves.
  const effectiveParams = useMemo(() => {
    if (tab === "saved" && !signedIn) {
      const p = new URLSearchParams(params);
      p.set("tab", "all");
      p.set("limit", "50");
      p.set("page", "1");
      return p;
    }
    return params;
  }, [params, tab, signedIn]);
  const catalogue = useQuery({
    queryKey: ["projects", effectiveParams.toString(), signedIn],
    queryFn: ({ signal }) => projectsApi.list(effectiveParams, signal),
    enabled: !personalTab || signedIn || tab === "saved",
    placeholderData: (prev) => prev,
  });
  const categories = useQuery({
    queryKey: ["project-categories"],
    queryFn: ({ signal }) => projectsApi.categories(signal),
    staleTime: 5 * 60_000,
  });
  const my = useQuery({
    queryKey: ["my-projects"],
    queryFn: ({ signal }) => projectsApi.myProjects(signal),
    enabled: signedIn,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["projects"] });
    void queryClient.invalidateQueries({ queryKey: ["my-projects"] });
  };

  const createMutation = useMutation({
    mutationFn: (title: string) => projectsApi.createPersonal(title),
    onSuccess: invalidate,
  });
  const archiveMutation = useMutation({
    mutationFn: (id: string) => projectsApi.archive(id),
    onSuccess: invalidate,
  });

  const projects = useMemo(
    () => (catalogue.data?.items ?? []).map(toProject),
    [catalogue.data],
  );
  const activeProjects = useMemo(
    () =>
      (my.data?.items ?? [])
        .filter((i) => i.status === "active" || i.status === "paused")
        .map(toActiveProject),
    [my.data],
  );

  return {
    signedIn,
    meLoading: me.isLoading,
    projects,
    counts: catalogue.data?.counts ?? my.data?.counts ?? null,
    meta: catalogue.data?.meta ?? null,
    categories: categories.data?.categories.map((c) => c.name) ?? [],
    technologies: categories.data?.technologies.map((t) => t.name) ?? [],
    activeProjects,
    myItems: my.data?.items ?? [],
    isLoading: catalogue.isLoading,
    isFetching: catalogue.isFetching,
    error: catalogue.error,
    refetch: catalogue.refetch,
    createPersonalProject: createMutation.mutateAsync,
    archiveProject: archiveMutation.mutateAsync,
    findProject: (id: string) => projects.find((p) => p.id === id) ?? null,
  };
}
