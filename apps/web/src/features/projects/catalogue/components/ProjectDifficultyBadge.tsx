import type { ProjectLevel } from "../types/projects.types";

const levelCls = (l: ProjectLevel) =>
  l === "Beginner" ? "bg-success-soft text-success-strong"
  : l === "Advanced" ? "bg-pill text-accent-purple"
  : "bg-pill text-primary-strong";

export function ProjectDifficultyBadge({ level, className = "" }: { level: ProjectLevel; className?: string }) {
  return (
    <span className={`${className} rounded-full px-2.5 py-1 text-xs font-semibold ${levelCls(level)}`}>
      {level}
    </span>
  );
}
