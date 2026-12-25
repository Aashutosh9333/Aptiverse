"use client";
import { useCurriculumVersions } from "../hooks/useCurriculumVersions";
import { VersionCard } from "./VersionCard";
import { VersionComparison } from "./VersionComparison";
export function CurriculumVersionHistory() {
  const { versions } = useCurriculumVersions();
  return (
    <div className="space-y-3">
      <VersionComparison />
      {versions.map((v) => <VersionCard key={v.version} version={v} />)}
      <p className="text-xs text-muted">Published versions are immutable snapshots. Restoring creates a new draft.</p>
    </div>
  );
}
