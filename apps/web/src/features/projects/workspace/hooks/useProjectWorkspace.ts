"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  toActivity,
  toChecks,
  toMilestones,
  toNotes,
  toProjectMeta,
  toRepository,
  toResources,
  workspaceApi,
  type WorkspaceResponse,
} from "../services/workspace.api";
import type { DialogKind, DrawerState, WorkspaceTab } from "../types/workspace.types";

/**
 * P16 server state (TanStack Query) + UI state. Every mutation invalidates
 * the workspace query so progress/readiness/dashboard stay consistent.
 */
export function useProjectWorkspace(projectId: string) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<WorkspaceTab>("Overview");
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [msg, setMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const query = useQuery({
    queryKey: ["project-workspace", projectId],
    queryFn: ({ signal }) => workspaceApi.get(projectId, signal),
    retry: false,
  });
  const ws: WorkspaceResponse | undefined = query.data?.item;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["project-workspace", projectId] });
    void queryClient.invalidateQueries({ queryKey: ["projects"] });
    void queryClient.invalidateQueries({ queryKey: ["my-projects"] });
  };
  const enrollMutation = useMutation({
    mutationFn: () => workspaceApi.enroll(projectId),
    onSuccess: invalidate,
  });
  const taskMutation = useMutation({
    mutationFn: (a: { taskId: string; status: string }) =>
      workspaceApi.setTask(projectId, a.taskId, a.status),
    onSuccess: invalidate,
  });
  const itemCreateMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      workspaceApi.createItem(projectId, body),
    onSuccess: invalidate,
  });
  const itemPatchMutation = useMutation({
    mutationFn: (a: { itemId: string; body: Record<string, unknown> }) =>
      workspaceApi.patchItem(projectId, a.itemId, a.body),
    onSuccess: invalidate,
  });
  const repoMutation = useMutation({
    mutationFn: (url: string) => workspaceApi.connectRepository(projectId, url),
    onSuccess: invalidate,
  });
  const enrollmentPatchMutation = useMutation({
    mutationFn: (patch: Record<string, unknown>) =>
      workspaceApi.patchEnrollment(projectId, patch),
    onSuccess: invalidate,
  });
  const submitMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      workspaceApi.submitRevision(projectId, body),
    onSuccess: invalidate,
  });

  const derived = useMemo(() => {
    if (!ws) return null;
    return {
      project: toProjectMeta(ws),
      milestones: toMilestones(ws),
      checks: toChecks(ws),
      repository: toRepository(ws),
      activity: toActivity(ws),
      notes: toNotes(ws),
      resources: toResources(ws),
      architecture: ws.project.architecture ?? { layers: [], facts: [] },
      functionalRequirements: ws.project.functionalRequirements,
      nonFunctionalRequirements: ws.project.nonFunctionalRequirements,
    };
  }, [ws]);

  return {
    ws,
    ...derived,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    tab, setTab,
    drawer, setDrawer,
    dialog,
    openDialog: (kind: DialogKind) => setDialog(kind),
    closeDialog: () => setDialog(null),
    msg, setMsg,
    errorMsg, setErrorMsg,
    enroll: enrollMutation.mutateAsync,
    setTask: taskMutation.mutateAsync,
    createItem: itemCreateMutation.mutateAsync,
    patchItem: itemPatchMutation.mutateAsync,
    connectRepository: repoMutation.mutateAsync,
    patchEnrollment: enrollmentPatchMutation.mutateAsync,
    submitRevision: submitMutation.mutateAsync,
    busy:
      enrollMutation.isPending || taskMutation.isPending ||
      itemCreateMutation.isPending || submitMutation.isPending,
  };
}

export type ProjectWorkspaceState = ReturnType<typeof useProjectWorkspace>;
