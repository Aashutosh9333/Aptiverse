"use client";
import { useState } from "react";
export function AuthorList({ authors, expandable = false }: { authors: string[]; expandable?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  if (!expandable || authors.length <= 3) return <span>{authors.join(", ")}</span>;
  return (
    <span>
      {expanded ? authors.join(", ") : `${authors.slice(0, 3).join(", ")}…`}{" "}
      <button type="button" onClick={() => setExpanded((v) => !v)} className="font-medium text-primary hover:underline">
        {expanded ? "Show less" : "Show all"}
      </button>
    </span>
  );
}
