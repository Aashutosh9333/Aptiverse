import { X } from "lucide-react";
import type { ConfirmDialogProps } from "../types/workspace.types";

export function ArchiveProjectDialog({ onClose, onConfirm }: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Archive Project?">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Archive Project?</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Progress and notes are kept. You can restore the project from My Projects.
        </p>
        <button onClick={onConfirm}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">
          Archive Project
        </button>
      </div>
    </div>
  );
}
