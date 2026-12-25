"use client";
import type { ResearchPaper } from "../../types/research.types";
import { formatAuthors, formatCount } from "../../utils/formatPaperMetadata";
export function ComparisonTable({ papers }: { papers: ResearchPaper[] }) {
  if (papers.length < 2)
    return <p className="rounded-xl bg-surface-subtle p-4 text-sm text-muted">Select at least two papers to compare them side by side.</p>;
  const rows: Array<[string, (p: ResearchPaper) => string]> = [
    ["Authors", (p) => formatAuthors(p.authors, 3)],
    ["Year", (p) => String(p.year)],
    ["Venue", (p) => p.venue],
    ["Type", (p) => p.type],
    ["Field", (p) => p.field],
    ["Tags", (p) => p.tags.join(", ")],
    ["Identifier", (p) => p.identifier.label],
    ["Reading progress", (p) => `${p.progress}% (${p.status})`],
    ["Your annotations", (p) => String(p.annotations)],
    ["Cited by (sample)", (p) => `~${formatCount(p.citedBy)}`],
    ["Abstract", (p) => p.abstract],
  ];
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="p-4 text-xs font-semibold uppercase tracking-wide text-muted">Attribute</th>
            {papers.map((p) => (
              <th key={p.id} scope="col" className="p-4 font-display font-bold leading-snug text-ink">{p.title}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([label, get]) => (
            <tr key={label}>
              <th scope="row" className="p-4 align-top text-xs font-semibold uppercase tracking-wide text-muted">{label}</th>
              {papers.map((p) => <td key={p.id} className="p-4 align-top leading-relaxed text-ink">{get(p)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
