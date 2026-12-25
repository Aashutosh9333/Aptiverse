"use client";
import { Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function DuplicateReportManager() {
  const openDialog = useModerationStore((s) => s.openDialog);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
      <p className="text-sm text-muted">Reports about the same resource are grouped into one case. Merge duplicates to keep one investigation.</p>
      <Btn onClick={() => openDialog("merge")}>Merge Duplicate Case</Btn>
    </div>
  );
}
