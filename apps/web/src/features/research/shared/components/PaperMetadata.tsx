import type { ResearchPaper } from "../../types/research.types";
import { formatPaperMetadata } from "../../utils/formatPaperMetadata";
export function PaperMetadata({ paper, className = "" }: { paper: ResearchPaper; className?: string }) {
  return <p className={`text-sm text-muted ${className}`}>{formatPaperMetadata(paper)}</p>;
}
