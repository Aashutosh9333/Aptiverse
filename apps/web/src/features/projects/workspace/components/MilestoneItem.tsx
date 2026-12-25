import { CheckCircle2, Circle, Clock } from "lucide-react";
import type { Milestone } from "../types/workspace.types";

export interface MilestoneItemProps {
  milestone: Milestone;
  onSelect: (title: string) => void;
}

export function MilestoneItem({ milestone: m, onSelect }: MilestoneItemProps) {
  return (
    <li>
      <button onClick={() => onSelect(m.title)} className="flex w-full items-center gap-3 py-3 text-left text-sm">
        {m.status === "Completed" ? <CheckCircle2 size={18} className="shrink-0 text-success" /> : m.status === "In Progress" ? <Clock size={18} className="shrink-0 text-primary" /> : <Circle size={18} className="shrink-0 text-muted" />}
        <span className="w-6 text-xs text-muted">{String(m.n).padStart(2, "0")}</span>
        <span className="flex-1 font-medium">{m.title}</span>
        <span className={`text-xs font-semibold ${m.status === "Completed" ? "text-success" : m.status === "In Progress" ? "text-primary-strong" : "text-muted"}`}>{m.status}</span>
        <span className="text-xs text-muted">{m.tasks} · {m.time}</span>
      </button>
    </li>
  );
}
