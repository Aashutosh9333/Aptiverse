"use client";
import { ChevronDown, ChevronUp } from "lucide-react";
export function ExpandRepliesButton({ expanded, total, onToggle }: { expanded: boolean; total: number; onToggle: () => void }) {
  return (
    <button onClick={onToggle} aria-expanded={expanded}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
      {expanded ? <ChevronUp size={15} aria-hidden /> : <ChevronDown size={15} aria-hidden />}
      {expanded ? "Collapse Replies" : `Show ${total} ${total === 1 ? "Reply" : "Replies"}`}
    </button>
  );
}
