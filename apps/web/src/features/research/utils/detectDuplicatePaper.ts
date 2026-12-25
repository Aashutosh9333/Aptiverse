import type { ResearchPaper } from "../types/research.types";
import { normalizeArxivId } from "./normalizeArxivId";
import { normalizeDOI } from "./normalizeDOI";

function normTitle(t: string): string { return t.toLowerCase().replace(/[^a-z0-9]/g, ""); }
function normId(label: string): string {
  return normalizeArxivId(normalizeDOI(label)).toLowerCase();
}
export function detectDuplicatePaper(
  candidate: { title: string; identifierLabel: string },
  papers: ResearchPaper[],
): ResearchPaper | null {
  const candId = normId(candidate.identifierLabel);
  return papers.find((p) =>
    normTitle(p.title) === normTitle(candidate.title) ||
    (candId.length > 4 && normId(p.identifier.label) === candId),
  ) ?? null;
}
