"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SORT_TO_PARAM } from "../data/catalogue.constants";
import { useProjectsUiStore } from "../store/projects-ui.store";
import type { CatalogueTabKey, ProjectSort } from "../types/projects.types";

/** UI filter state only; filtering itself happens on the server. */
export function useProjectFilters() {
  const [tab, setTabState] = useState<CatalogueTabKey>("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [level, setLevel] = useState("Difficulty");
  const [tech, setTech] = useState("Technology");
  const [sort, setSort] = useState<ProjectSort>("Recommended");
  const [page, setPage] = useState(1);
  const grid = useProjectsUiStore((s) => s.grid);
  const setGrid = useProjectsUiStore((s) => s.setGrid);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const setTab = useCallback((next: CatalogueTabKey) => {
    setTabState(next);
    setPage(1);
  }, []);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    p.set("tab", tab);
    if (debouncedQuery) p.set("q", debouncedQuery);
    if (cat !== "All") p.set("category", cat);
    if (level !== "Difficulty") p.set("level", level.toLowerCase());
    if (tech !== "Technology") p.set("tech", tech);
    p.set("sort", SORT_TO_PARAM[sort]);
    p.set("page", String(page));
    p.set("limit", "9");
    return p;
  }, [tab, debouncedQuery, cat, level, tech, sort, page]);

  const resetFilters = useCallback(() => {
    setLevel("Difficulty");
    setCat("All");
    setTech("Technology");
    setQuery("");
    setPage(1);
  }, []);

  return {
    tab, setTab, query, setQuery, cat, setCat, level, setLevel,
    tech, setTech, sort, setSort, grid, setGrid, page, setPage,
    params, resetFilters,
  };
}
