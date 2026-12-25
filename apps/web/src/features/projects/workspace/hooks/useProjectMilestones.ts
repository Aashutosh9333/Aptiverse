"use client";
import { useMemo } from "react";
import { toMilestoneTasks } from "../services/workspace.api";
import type { Milestone } from "../types/workspace.types";
import type { ProjectWorkspaceState } from "./useProjectWorkspace";

/** Milestone/checklist selectors + task actions over workspace state. */
export function useProjectMilestones(state: ProjectWorkspaceState) {
  const milestones = state.milestones ?? [];
  const currentMilestone =
    milestones.find((m) => m.status === "In Progress") ?? milestones[0];
  const tasks = useMemo(
    () => (state.ws ? toMilestoneTasks(state.ws, currentMilestone?.id ?? null) : []),
    [state.ws, currentMilestone?.id],
  );
  const locked =
    !state.ws?.viewer.enrolled ||
    state.ws.progress.verified ||
    ["submitted", "under-review", "accepted"].includes(
      state.ws.progress.submissionStatus ?? "",
    );

  const toggleTask = async (index: number) => {
    const task = tasks[index];
    if (!task || locked) return;
    if (task.custom) {
      await state.patchItem({
        itemId: task.id,
        body: { status: task.done ? "open" : "done" },
      });
    } else {
      await state.setTask({
        taskId: task.id,
        status: task.done ? "pending" : "completed",
      });
    }
  };

  const completeMilestone = async () => {
    if (!state.ws || !currentMilestone || locked) return;
    const milestone = state.ws.milestones.find((m) => m.id === currentMilestone.id);
    for (const task of milestone?.tasks ?? []) {
      if (task.required && task.progressStatus !== "completed") {
        await state.setTask({ taskId: task.id, status: "completed" });
      }
    }
  };

  const findMilestone = (title: string | null): Milestone | undefined =>
    milestones.find((m) => m.title === title);

  return { milestones, currentMilestone, tasks, toggleTask, completeMilestone, locked, findMilestone };
}
