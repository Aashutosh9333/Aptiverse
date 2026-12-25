import { ExternalLink, FileCode2 } from "lucide-react";
import type { ReviewDetail } from "../types/revision.types";

/**
 * P11 left rail: submitted artifacts/links for this revision. Repository
 * contents are never fetched or executed — links open externally only.
 */
export function ChangedFilesPanel({ item }: { item: ReviewDetail }) {
  const links = [
    ["Pull request", item.revision.prUrl],
    ["Repository", item.revision.repositoryUrl],
    ["Deployment", item.revision.deploymentUrl],
    ["README", item.revision.readmeUrl],
  ].filter(([, url]) => Boolean(url)) as [string, string][];
  return (
    <aside className="rounded-2xl border border-border bg-surface p-4 xl:sticky xl:top-24">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold">Submission Artifacts</h2>
        <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-bold">{links.length}</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {links.map(([label, url]) => (
          <li key={label}>
            <a href={url} target="_blank" rel="noreferrer" className="block rounded-xl p-3 hover:bg-surface-subtle">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <FileCode2 size={15} className="shrink-0 text-primary" />
                <span className="truncate">{label}</span>
                <ExternalLink size={13} className="ml-auto shrink-0 text-muted" />
              </span>
              <span className="mt-1 block truncate font-mono text-xs text-muted">{url}</span>
            </a>
          </li>
        ))}
        {links.length === 0 ? (
          <li className="p-3 text-sm text-muted">No artifact links on this revision.</li>
        ) : null}
      </ul>
      <div className="mt-4 border-t border-border pt-3 text-xs text-muted">
        <p>Contributor self-check: <b className="text-ink">{item.revision.acSelf}/10</b></p>
        <p className="mt-1">Links are inspected manually by the reviewer; APTIVERSE never executes submitted code.</p>
      </div>
    </aside>
  );
}
