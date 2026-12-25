import { ExternalLink } from "lucide-react";
import type { PaperIdentifier } from "../../types/research.types";
export function SourceLink({ identifier, className = "" }: { identifier: PaperIdentifier; className?: string }) {
  return (
    <a href={identifier.url} target="_blank" rel="noreferrer"
      className={`inline-flex items-center gap-1 font-medium text-primary hover:underline ${className}`}>
      {identifier.label}<ExternalLink aria-hidden className="h-3.5 w-3.5" />
    </a>
  );
}
