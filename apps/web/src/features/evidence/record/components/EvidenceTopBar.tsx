import Link from "next/link";
import { ArrowLeft, Share2 } from "lucide-react";

interface EvidenceTopBarProps {
  inPortfolio: boolean;
  onTogglePortfolio: () => void;
}

/** P12 breadcrumb row: back to submission, portfolio toggle, share. */
export function EvidenceTopBar({ inPortfolio, onTogglePortfolio }: EvidenceTopBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Link href="/submissions/sub-1042" className="flex items-center gap-1.5 font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} />Back to Submission
      </Link>
      <div className="ml-auto flex flex-wrap gap-2">
        <button className="rounded-[10px] border border-border bg-surface px-3.5 py-2 font-medium">My Evidence</button>
        <button onClick={onTogglePortfolio}
          className={`rounded-[10px] px-4 py-2 font-semibold text-white ${inPortfolio ? "bg-success" : "bg-primary-filled hover:bg-primary-strong"}`}>
          {inPortfolio ? "In Portfolio ✓" : "Add to Portfolio"}
        </button>
        <button className="flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2 font-medium">
          <Share2 size={15} />Share Evidence
        </button>
      </div>
    </div>
  );
}
