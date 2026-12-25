"use client";
import { X } from "lucide-react";
import type { Project } from "../types/projects.types";
import { checkProjectPrerequisites } from "../utils/checkProjectPrerequisites";

interface Props {
  open: boolean;
  project: Project | null;
  onClose: () => void;
  onConfirm: (project: Project) => void;
}

export function StartProjectDialog({ open, project, onClose, onConfirm }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Start {project?.title ?? "Project"}</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Milestones will be created in your P16 Project Workspace. Submission, review and evidence reuse the existing Aptiverse workflow.
        </p>
        {project ? (
          <p className="mt-2 text-sm text-muted">Prerequisites: <b className="text-ink">{checkProjectPrerequisites(project).message}</b></p>
        ) : null}
        <button
          onClick={() => { if (project) onConfirm(project); }}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">
          Start Project
        </button>
      </div>
    </div>
  );
}
