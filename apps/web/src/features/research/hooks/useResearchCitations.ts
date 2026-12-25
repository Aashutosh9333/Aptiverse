"use client";
import { researchCitationsApi } from "../services/researchCitations.api";
import { useResearchStore } from "../store/research-ui.store";
import { buildBibliography } from "../utils/formatCitation";
export function useResearchCitations() {
  const papers = useResearchStore((s) => s.papers);
  const style = useResearchStore((s) => s.citationStyle);
  const ids = useResearchStore((s) => s.citationPaperIds);
  const selected = papers.filter((p) => ids.includes(p.id));
  const bibliography = buildBibliography(selected, style);
  return { selected, bibliography, style, endpoint: researchCitationsApi.endpoints.format };
}
