"use client";
import { useMemo } from "react";
import { researchLibraryApi } from "../services/researchLibrary.api";
import { useResearchStore } from "../store/research-ui.store";
import type { ResearchPaper } from "../types/research.types";

export function filterPapers(papers: ResearchPaper[], s: ReturnType<typeof useResearchStore.getState>): ResearchPaper[] {
  let list = papers.filter((p) => (s.smartFilter === "archived" ? p.archived : !p.archived));
  switch (s.smartFilter) {
    case "recent": list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 6); break;
    case "unread": list = list.filter((p) => p.status === "unread"); break;
    case "queue": list = list.filter((p) => p.queuePriority !== null); break;
    case "reading": list = list.filter((p) => p.status === "reading"); break;
    case "completed": list = list.filter((p) => p.status === "completed"); break;
    case "favorites": list = list.filter((p) => p.favorite); break;
    default: break;
  }
  const q = s.query.trim().toLowerCase();
  if (q) list = list.filter((p) => [p.title, p.venue, p.field, ...p.authors, ...p.tags].join(" ").toLowerCase().includes(q));
  if (s.filters.status !== "all") list = list.filter((p) => p.status === s.filters.status);
  if (s.filters.tag !== "all") list = list.filter((p) => p.tags.includes(s.filters.tag));
  if (s.filters.pdfOnly) list = list.filter((p) => p.pdfAvailable);
  switch (s.sort) {
    case "title": list = [...list].sort((a, b) => a.title.localeCompare(b.title)); break;
    case "year-desc": list = [...list].sort((a, b) => b.year - a.year); break;
    case "year-asc": list = [...list].sort((a, b) => a.year - b.year); break;
    case "progress": list = [...list].sort((a, b) => b.progress - a.progress); break;
    default: list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  }
  return list;
}
export function useResearchLibrary() {
  const state = useResearchStore();
  const visible = useMemo(() => filterPapers(state.papers, state), [state]);
  return { papers: state.papers, visible, endpoint: researchLibraryApi.endpoints.list };
}
