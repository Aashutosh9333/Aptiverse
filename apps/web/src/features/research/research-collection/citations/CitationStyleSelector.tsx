"use client";
import { useResearchStore } from "../../store/research-ui.store";
import type { CitationStyle } from "../../types/research.types";
const styles: CitationStyle[] = ["APA", "MLA", "IEEE", "BibTeX"];
export function CitationStyleSelector() {
  const style = useResearchStore((s) => s.citationStyle);
  const setCitationStyle = useResearchStore((s) => s.setCitationStyle);
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Citation style">
      {styles.map((s) => (
        <button key={s} type="button" aria-pressed={style === s} onClick={() => setCitationStyle(s)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${style === s
            ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>{s}</button>
      ))}
    </div>
  );
}
