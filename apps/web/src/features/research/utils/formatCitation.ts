import type { CitationStyle, ResearchPaper } from "../types/research.types";

function surname(name: string): string {
  const parts = name.replace(/\./g, "").split(" ").filter(Boolean);
  return parts[parts.length - 1] ?? name;
}
function initials(name: string): string {
  return name.split(" ").slice(0, -1).map((w) => `${w[0]}.`).join(" ");
}
function bibKey(paper: ResearchPaper): string {
  const first = surname(paper.authors[0] ?? "anon").toLowerCase();
  const word = paper.title.split(" ").find((w) => w.length > 3)?.toLowerCase().replace(/[^a-z]/g, "") ?? "paper";
  return `${first}${paper.year}${word}`;
}
export function formatCitation(paper: ResearchPaper, style: CitationStyle): string {
  const authors = paper.authors;
  switch (style) {
    case "APA": {
      const list = authors.map((a) => `${surname(a)}, ${initials(a)}`).join(", ");
      return `${list} (${paper.year}). ${paper.title}. ${paper.venue}. ${paper.identifier.url}`;
    }
    case "MLA": {
      const first = authors[0] ?? "Unknown";
      const rest = authors.length > 1 ? ", et al." : "";
      return `${surname(first)}, ${first.split(" ").slice(0, -1).join(" ")}${rest} "${paper.title}." ${paper.venue}, ${paper.year}.`;
    }
    case "IEEE": {
      const list = authors.map((a) => `${initials(a)} ${surname(a)}`).join(", ");
      return `${list}, "${paper.title}," ${paper.venue}, ${paper.year}.`;
    }
    case "BibTeX": {
      const entry = paper.type.toLowerCase().includes("journal") ? "article" : "inproceedings";
      const venueField = entry === "article" ? "journal" : "booktitle";
      return `@${entry}{${bibKey(paper)},\n  title = {${paper.title}},\n  author = {${authors.join(" and ")}},\n  ${venueField} = {${paper.venue}},\n  year = {${paper.year}},\n  url = {${paper.identifier.url}}\n}`;
    }
  }
}
export function buildBibliography(papers: ResearchPaper[], style: CitationStyle): string {
  if (style === "BibTeX") return papers.map((p) => formatCitation(p, style)).join("\n\n");
  return papers.map((p, i) => (style === "IEEE" ? `[${i + 1}] ${formatCitation(p, style)}` : formatCitation(p, style))).join("\n\n");
}
