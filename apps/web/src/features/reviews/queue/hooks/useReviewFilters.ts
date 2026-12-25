"use client";
import { useCallback, useMemo, useState } from "react";
import type { ReviewSort, ReviewTab } from "../types/reviewQueue.types";

/** Tab / search / type chip / sort / page UI state → server query params. */
export function useReviewFilters() {
  const [tab, setTabState] = useState<ReviewTab>("All Pending");
  const [query, setQueryState] = useState("");
  const [chip, setChipState] = useState("All Types");
  const [sort, setSortState] = useState<ReviewSort>("Oldest First");
  const [page, setPage] = useState(1);

  const setTab = useCallback((t: ReviewTab) => { setTabState(t); setPage(1); }, []);
  const setQuery = useCallback((q: string) => { setQueryState(q); setPage(1); }, []);
  const setChip = useCallback((c: string) => { setChipState(c); setPage(1); }, []);
  const setSort = useCallback((s: ReviewSort) => { setSortState(s); setPage(1); }, []);

  const scope: "queue" | "assigned" | "completed" =
    tab === "Assigned to Me" ? "assigned"
    : tab === "Completed" || tab === "Review History" ? "completed"
    : "queue";

  const params = useMemo(() => {
    const p = new URLSearchParams();
    p.set("page", String(page));
    p.set("limit", "10");
    p.set("sort", sort === "Newest First" ? "newest" : sort === "Title A–Z" ? "title" : "oldest");
    if (query.trim()) p.set("q", query.trim());
    if (chip === "Projects") p.set("domain", "project");
    if (chip === "Open Source") p.set("domain", "contribution");
    if (tab === "Unassigned") p.set("assigned", "unassigned");
    if (tab === "Resubmissions") p.set("resubmission", "true");
    if (tab === "Review History") p.set("assigned", "all");
    return p;
  }, [page, sort, query, chip, tab]);

  const resetFilters = useCallback(() => {
    setChipState("All Types");
    setQueryState("");
    setPage(1);
  }, []);

  return { tab, setTab, query, setQuery, chip, setChip, sort, setSort, page, setPage, scope, params, resetFilters };
}
