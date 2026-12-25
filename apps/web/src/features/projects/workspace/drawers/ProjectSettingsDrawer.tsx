import { X } from "lucide-react";

export interface ProjectSettingsDrawerProps {
  statusLine: string;
  archived: boolean;
  onClose: () => void;
  onRepositoryConnection: () => void;
  onArchiveProject: () => void;
  onRestoreProject: () => void;
}

export function ProjectSettingsDrawer({
  statusLine, archived, onClose, onRepositoryConnection, onArchiveProject, onRestoreProject,
}: ProjectSettingsDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label="settings" onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Project Settings</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-3 text-sm">
          <p className="text-muted">{statusLine}</p>
          <button onClick={onRepositoryConnection} className="w-full rounded-[10px] border border-border py-3 font-semibold">Repository Connection</button>
          {archived ? (
            <button onClick={onRestoreProject} className="w-full rounded-[10px] border border-border py-3 font-semibold">Restore Project</button>
          ) : (
            <button onClick={onArchiveProject} className="w-full rounded-[10px] border border-error py-3 font-semibold text-error">Archive Project</button>
          )}
        </div>
      </aside>
    </div>
  );
}
