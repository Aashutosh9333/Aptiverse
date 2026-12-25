"use client";
import { researchPapersApi } from "../services/researchPapers.api";
import { useResearchStore } from "../store/research-ui.store";
export function usePaperInspector() {
  const papers = useResearchStore((s) => s.papers);
  const selectedPaperId = useResearchStore((s) => s.selectedPaperId);
  const paper = papers.find((p) => p.id === selectedPaperId) ?? papers[0] ?? null;
  const related = paper ? papers.filter((p) => p.id !== paper.id && p.tags.some((t) => paper.tags.includes(t))).slice(0, 3) : [];
  return { paper, related, endpoint: researchPapersApi.endpoints.get };
}
