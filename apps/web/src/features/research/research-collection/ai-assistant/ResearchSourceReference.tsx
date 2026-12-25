import { BookMarked } from "lucide-react";
export function ResearchSourceReference({ source }: { source: string }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
      <BookMarked aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
      <span>Source: {source}</span>
    </p>
  );
}
