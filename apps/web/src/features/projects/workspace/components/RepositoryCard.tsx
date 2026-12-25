import { Github } from "lucide-react";
import type { RepositoryInfo } from "../types/workspace.types";

export interface RepositoryCardProps {
  repository: RepositoryInfo;
  onOpenRepository: () => void;
  onSyncRepository: () => void;
  onManageConnection: () => void;
}

export function RepositoryCard({
  repository, onOpenRepository, onSyncRepository, onManageConnection,
}: RepositoryCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-display font-bold"><Github size={18} /> GitHub Repository</h2>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${repository.connected ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>{repository.connected ? "Connected" : "Not connected"}</span></div>
      <p className="mt-3 rounded-xl bg-surface-subtle p-3 text-sm">{repository.fullName}<br /><span className="text-xs text-muted">{repository.connected ? `${repository.branch} branch` : "Connect your repository before submitting for review."}</span></p>
      <p className="mt-2 text-xs text-muted">{repository.statsNote}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={onOpenRepository} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">{repository.connected ? "Open Repository" : "Connect Repository"}</button>
        <button onClick={onSyncRepository} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Sync Repository</button>
      </div>
      <button onClick={onManageConnection} className="mt-2 w-full text-sm font-medium text-muted">Manage Connection</button>
    </article>
  );
}
