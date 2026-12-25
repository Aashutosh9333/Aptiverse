import type { ProjectMode } from "../types/projects.types";

export function ProjectModeBadge({ mode }: { mode: ProjectMode }) {
  return <span>{mode}</span>;
}
