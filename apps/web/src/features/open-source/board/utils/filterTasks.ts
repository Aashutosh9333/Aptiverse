import type { Task } from "../data/tasks.mock";
import type { SourceFilter } from "../types/board.types";

export type TaskFilterState = {
  query: string;
  chip: string;
  source: SourceFilter;
};

/** P08 board filtering: search text, category chip and source switch. */
export function filterTasks(tasks: Task[], f: TaskFilterState): Task[] {
  return tasks.filter((t) => {
    const q = f.query.trim().toLowerCase();
    const matchQ = !q || `${t.title} ${t.repo} ${t.tags.join(" ")}`.toLowerCase().includes(q);
    const matchChip = f.chip === "All Tasks"
      || (f.chip === "Beginner Friendly" && t.level === "Beginner")
      || t.tags.some((tag) => tag.toLowerCase() === f.chip.toLowerCase())
      || t.kind.toLowerCase() === f.chip.toLowerCase();
    const matchSource = f.source === "All Opportunities"
      || (f.source === "Aptiverse Tasks" && t.source === "Aptiverse Task")
      || (f.source === "GitHub Issues" && t.source !== "Aptiverse Task");
    return matchQ && matchChip && matchSource;
  });
}
