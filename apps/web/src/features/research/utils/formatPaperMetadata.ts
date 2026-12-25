import type { ResearchPaper } from "../types/research.types";
export function formatAuthors(authors: string[], max = 2): string {
  if (authors.length <= max) return authors.join(", ");
  return `${authors.slice(0, max).join(", ")} et al.`;
}
export function formatPaperMetadata(paper: ResearchPaper): string {
  return `${formatAuthors(paper.authors)} · ${paper.year} · ${paper.venue}`;
}
export function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`;
  return String(n);
}
