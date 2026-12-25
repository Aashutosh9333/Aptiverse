"use client";
import { highlightParts } from "../utils/highlightText";
export function HighlightedText({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((p, i) => p.match
        ? <mark key={i} className="rounded bg-pill px-0.5 text-primary-strong">{p.text}</mark>
        : <span key={i}>{p.text}</span>)}
    </>
  );
}
