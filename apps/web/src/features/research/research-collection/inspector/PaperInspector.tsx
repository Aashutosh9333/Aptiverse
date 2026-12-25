"use client";
import { usePaperInspector } from "../../hooks/usePaperInspector";
import { AuthorList } from "../../shared/components/AuthorList";
import { SourceLink } from "../../shared/components/SourceLink";
import { PaperAbstract } from "./PaperAbstract";
import { PaperActions } from "./PaperActions";
import { PaperCitationPreview } from "./PaperCitationPreview";
import { PaperCollections } from "./PaperCollections";
import { PaperInspectorHeader } from "./PaperInspectorHeader";
import { PaperNotesPreview } from "./PaperNotesPreview";
import { PaperReadingProgress } from "./PaperReadingProgress";
import { RelatedPapers } from "./RelatedPapers";
export function PaperInspector() {
  const { paper } = usePaperInspector();
  if (!paper) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
        Select a paper to see its details, abstract, citations and your reading progress.
      </div>
    );
  }
  const meta: Array<[string, React.ReactNode]> = [
    ["Published", paper.year], ["Venue", paper.venue], ["Type", paper.type],
    ["Identifier", <SourceLink key="id" identifier={paper.identifier} />],
    ["Field", paper.field],
  ];
  return (
    <div className="space-y-5 rounded-2xl border border-border bg-surface p-5">
      <PaperInspectorHeader paper={paper} />
      <div>
        <h3 className="font-display text-[22px] font-bold leading-tight text-ink">{paper.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted"><AuthorList authors={paper.authors} expandable /></p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-pill/50 p-4">
        {meta.map(([label, value]) => (
          <div key={label} className={label === "Field" ? "col-span-2" : ""}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <PaperActions paper={paper} />
      <PaperAbstract abstract={paper.abstract} />
      <PaperReadingProgress paper={paper} />
      <PaperCollections paper={paper} />
      <PaperNotesPreview paper={paper} />
      <PaperCitationPreview paper={paper} />
      <RelatedPapers />
    </div>
  );
}
