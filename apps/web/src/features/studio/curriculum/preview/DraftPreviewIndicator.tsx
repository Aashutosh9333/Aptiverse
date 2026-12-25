"use client";
import { Eye } from "lucide-react";
export function DraftPreviewIndicator({ version }: { version?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-strong">
      <Eye size={13} /> Draft preview{version ? ` · ${version}` : ""} — learners still see the published version
    </span>
  );
}
