import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** P11 breadcrumb row: back to queue + submission timeline. */
export function ReviewTopBar({ submissionId }: { submissionId: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Link href="/reviews" className="flex items-center gap-1.5 font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} />Back to Review Queue
      </Link>
      <div className="ml-auto flex flex-wrap gap-2">
        <Link href={`/submissions/${submissionId.toLowerCase()}`} className="rounded-[10px] border border-border bg-surface px-3.5 py-2 font-medium hover:border-primary">Submission Timeline</Link>
      </div>
    </div>
  );
}
