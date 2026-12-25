import type { ReadingStatus } from "../../types/research.types";
import { readingStatusLabel } from "../types/shared.types";
export function ReadingStatusBadge({ status, progress }: { status: ReadingStatus; progress: number }) {
  if (status === "completed")
    return <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-success-strong">Completed · 100%</span>;
  if (status === "reading")
    return <span className="text-xs font-semibold text-primary">Reading · {progress}%</span>;
  return <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted">{readingStatusLabel[status]}</span>;
}
