"use client";
import type { ActiveProject } from "../types/projects.types";
import { ActiveProjectCard } from "./ActiveProjectCard";

interface Props {
  activeProjects: ActiveProject[];
  signedIn: boolean;
  onViewMyProjects: () => void;
  onArchive: (id: string) => void;
}

export function ContinueBuilding({ activeProjects, signedIn, onViewMyProjects, onArchive }: Props) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div><h2 className="font-display text-lg font-bold">Continue Building</h2><p className="text-sm text-muted">Pick up where you left off.</p></div>
        <button onClick={onViewMyProjects} className="text-sm font-semibold text-primary">View My Projects →</button>
      </div>
      {activeProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="font-display font-bold">{signedIn ? "No active projects yet" : "Sign in to track your projects"}</p>
          <p className="mt-1 text-sm text-muted">
            {signedIn
              ? "Start a project below and it will appear here with your real progress."
              : "Guests can browse the catalogue. Sign in to start a project and save your progress."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {activeProjects.map((a) => (
            <ActiveProjectCard key={a.id} active={a} onArchive={onArchive} />
          ))}
        </div>
      )}
    </section>
  );
}
