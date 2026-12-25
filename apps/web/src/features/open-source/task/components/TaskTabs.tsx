import { taskTabs } from "../data/task.mock";

interface TaskTabsProps {
  tab: string;
  onSelect: (tab: string) => void;
}

/** P09 section tab bar (selection state lives in useTaskBrief). */
export function TaskTabs({ tab, onSelect }: TaskTabsProps) {
  return (
    <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {taskTabs.map((t) => (
        <button key={t} onClick={() => onSelect(t)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
