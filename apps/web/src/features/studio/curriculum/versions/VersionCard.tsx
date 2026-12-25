"use client";
import { StatusBadge } from "../components/studio-ui";
import type { VersionRecord } from "../types/curriculum.types";
import { RestoreVersionAction } from "./RestoreVersionAction";
export function VersionCard({ version }: { version: VersionRecord }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-sm font-bold text-ink">{version.version}</p>
        <StatusBadge status={version.status} />
      </div>
      <p className="mt-1 text-xs text-muted">{version.date} · {version.author} · {version.courses} courses · {version.lessons} lessons · {version.learners} learners</p>
      <p className="mt-2 text-sm text-muted">{version.notes}</p>
      <div className="mt-3"><RestoreVersionAction version={version} /></div>
    </article>
  );
}
