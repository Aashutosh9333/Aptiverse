import type { RepositoryInfo } from "../types/workspace.types";

export interface RepositoryTabProps {
  repository: RepositoryInfo;
  onSyncRepository: () => void;
  onManageConnection: () => void;
}

export function RepositoryTab({ repository, onSyncRepository, onManageConnection }: RepositoryTabProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">Repository</h2>
      {repository.connected ? (
        <p className="mt-2 text-sm text-muted">
          {repository.url ? (
            <a href={repository.url} target="_blank" rel="noreferrer" className="font-semibold text-primary-strong underline">{repository.fullName}</a>
          ) : repository.fullName}
          {" "}· {repository.branch} branch
          {repository.deploymentUrl ? <> · Deployment: <a href={repository.deploymentUrl} target="_blank" rel="noreferrer" className="underline">{repository.deploymentUrl}</a></> : null}
          {repository.readmeUrl ? <> · README: <a href={repository.readmeUrl} target="_blank" rel="noreferrer" className="underline">{repository.readmeUrl}</a></> : null}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">No repository connected yet. Connect your GitHub repository before submitting for review.</p>
      )}
      <p className="mt-2 text-xs text-muted">{repository.statsNote}</p>
      <div className="mt-4 flex gap-2">
        <button onClick={onSyncRepository} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Sync Repository</button>
        <button onClick={onManageConnection} className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">{repository.connected ? "Manage Connection" : "Connect Repository"}</button>
      </div>
    </article>
  );
}
