"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GoalMetric, LearningGoalItem } from "@aptiverse/types";
import { progressApi, type GoalInput } from "../services/progress.api";
import type { LearningGoal } from "../types/progress.types";

const METRIC_LABELS: Record<GoalMetric, string> = {
  lessons: "lessons",
  activities: "activities",
  quizzes: "quizzes",
  contributions: "contributions",
  learning_time: "hours",
};

function toGoal(item: LearningGoalItem): LearningGoal {
  const { progress } = item;
  const meta = progress.available
    ? `${progress.current ?? 0}/${progress.target} ${METRIC_LABELS[item.metricType]}${
        item.targetDate
          ? ` · by ${new Date(item.targetDate).toLocaleDateString()}`
          : ""
      }`
    : "Progress unavailable — learning time is not tracked yet";
  return {
    id: item.id,
    title: item.title,
    meta,
    pct: progress.pct,
    status:
      progress.derivedStatus === "completed"
        ? "Completed"
        : progress.derivedStatus === "overdue"
          ? "Overdue"
          : progress.derivedStatus === "archived"
            ? "Archived"
            : "In Progress",
    metricType: item.metricType,
    targetValue: item.targetValue,
    targetDate: item.targetDate,
  };
}

/** Real goals CRUD; progress is server-computed, mutations invalidate. */
export function useLearningGoals(enabled: boolean) {
  const queryClient = useQueryClient();
  const [goalOpen, setGoalOpen] = useState(false);
  const [editing, setEditing] = useState<LearningGoal | null>(null);

  const query = useQuery({
    queryKey: ["goals"],
    queryFn: ({ signal }) => progressApi.goals(signal),
    enabled,
  });
  const goals = useMemo(
    () => (query.data?.items ?? []).map(toGoal),
    [query.data],
  );

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["goals"] });
    void queryClient.invalidateQueries({ queryKey: ["analytics-overview"] });
  };
  const create = useMutation({
    mutationFn: (input: GoalInput) => progressApi.createGoal(input),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<GoalInput> }) =>
      progressApi.updateGoal(id, input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => progressApi.deleteGoal(id),
    onSuccess: invalidate,
  });

  const openCreate = () => {
    setEditing(null);
    setGoalOpen(true);
  };
  const openEdit = (g: LearningGoal) => {
    setEditing(g);
    setGoalOpen(true);
  };
  const saveGoal = async (input: GoalInput) => {
    if (editing) await update.mutateAsync({ id: editing.id, input });
    else await create.mutateAsync(input);
    setGoalOpen(false);
    setEditing(null);
  };
  const deleteGoal = async (id: string) => {
    await remove.mutateAsync(id);
    setGoalOpen(false);
    setEditing(null);
  };

  return {
    goals,
    goalOpen,
    setGoalOpen,
    editing,
    openCreate,
    openEdit,
    saveGoal,
    deleteGoal,
    saving: create.isPending || update.isPending,
    error: query.error ?? create.error ?? update.error ?? remove.error,
  };
}
