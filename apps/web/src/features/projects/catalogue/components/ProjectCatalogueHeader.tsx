"use client";
import { Plus } from "lucide-react";

interface Props {
  onMyProjects: () => void;
  onCreate: () => void;
}

export function ProjectCatalogueHeader({ onMyProjects, onCreate }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight">Build Real Projects</h1>
        <p className="mt-1 max-w-xl text-sm text-muted">Apply your knowledge, solve real engineering problems and build projects that demonstrate your practical skills.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={onMyProjects} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">My Projects</button>
        <button onClick={onCreate} className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Create Personal Project</button>
      </div>
    </div>
  );
}
