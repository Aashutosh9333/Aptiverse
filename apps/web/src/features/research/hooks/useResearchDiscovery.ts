"use client";
import { useMemo, useState } from "react";
import { discoveryPapers } from "../data/research.mock";
import { researchDiscoveryApi } from "../services/researchDiscovery.api";
import { useResearchStore } from "../store/research-ui.store";
export function useResearchDiscovery() {
  const papers = useResearchStore((s) => s.papers);
  const [query, setQuery] = useState("");
  const [field, setField] = useState("all");
  const results = useMemo(() => discoveryPapers.filter((p) =>
    (field === "all" || p.field === field) &&
    (!query.trim() || [p.title, ...p.authors, ...p.tags].join(" ").toLowerCase().includes(query.trim().toLowerCase()))),
  [query, field]);
  const savedIds = new Set(papers.map((p) => p.id));
  return { query, setQuery, field, setField, results, savedIds,
    providers: researchDiscoveryApi.providers, endpoint: researchDiscoveryApi.endpoints.discover };
}
