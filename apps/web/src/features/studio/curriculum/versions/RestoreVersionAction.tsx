"use client";
import { RotateCcw } from "lucide-react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { VersionRecord } from "../types/curriculum.types";
export function RestoreVersionAction({ version }: { version: VersionRecord }) {
  const s = useCurriculumStore();
  if (version.status === "Draft") return <span className="text-xs font-semibold text-muted">Current draft revision</span>;
  return (
    <button onClick={() => s.notify(`Draft restored from ${version.version}. Published snapshot stays immutable.`)}
      className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline">
      <RotateCcw size={14} /> Restore as Draft
    </button>
  );
}
