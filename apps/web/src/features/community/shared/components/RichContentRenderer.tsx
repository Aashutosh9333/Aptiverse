import type { ReactNode } from "react";
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[0.85em] text-primary-strong">{part.slice(1, -1)}</code>;
    return <span key={i}>{part}</span>;
  });
}
export function RichContentRenderer({ paragraphs, className = "" }: { paragraphs: string[]; className?: string }) {
  return (
    <div className={`space-y-3 text-[15px] leading-relaxed text-ink ${className}`}>
      {paragraphs.map((p, i) => p.startsWith("## ")
        ? <h3 key={i} className="pt-2 font-display text-lg font-bold">{p.slice(3)}</h3>
        : p.startsWith("- ")
          ? <ul key={i} className="list-disc space-y-1 pl-5">{p.split("\n").map((li, j) => <li key={j}>{inline(li.replace(/^- /, ""))}</li>)}</ul>
          : <p key={i}>{inline(p)}</p>)}
    </div>
  );
}
