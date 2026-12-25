"use client";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "./useCareer";
/** Task toggle/add write through to the B15 API when signed in. */
export function usePreparationTasks() {
  const tasks = usePrep((s) => s.tasks);
  const { toggleTask, addTask, live } = useCareerMutations();
  return { tasks, toggleTask, addTask, live };
}
