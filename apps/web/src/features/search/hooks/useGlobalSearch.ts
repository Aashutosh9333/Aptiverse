"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { searchApi } from "../services/search.api";
import {
  KIND_TO_TYPE,
  toSearchResult,
  type SearchFilters,
  type SearchResult,
  type SearchTab,
} from "../types/search.types";

const PER_PAGE = 10;
const GUEST_HISTORY_KEY = "aptiverse-search-history";
const DATE_TO_PARAM: Record<string, string> = {
  "Past week": "week",
  "Past month": "month",
  "Past year": "year",
};
const PERSONAL_TO_PARAM: Record<string, string> = {
  "Saved items": "saved",
  "Enrolled courses": "enrolled",
  "My workspace": "workspace",
};
const INITIAL_FILTERS: SearchFilters = {
  kinds: [],
  levels: [],
  techs: [],
  sources: [],
  date: "Any time",
  personal: [],
};

function readGuestHistory(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, 10)
      : [];
  } catch {
    return [];
  }
}

/**
 * P13 state: server state via TanStack Query (debounced + abort-cancelled),
 * UI state local, query/filters mirrored to the URL. History is recorded
 * only on intentional actions (submit, suggestion, result open).
 */
export function useGlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [tab, setTab] = useState<SearchTab>("All");
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);
  const [sort, setSort] = useState("Relevance");
  const [grid, setGrid] = useState(false);
  const [localSaved, setLocalSaved] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<SearchResult | null>(null);
  const [guestHistory, setGuestHistory] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setGuestHistory(readGuestHistory()), []);

  // Debounce typing (300 ms); TanStack cancels superseded requests.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // Mirror the committed query to the URL (shareable/back-button friendly).
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedQuery) params.set("q", debouncedQuery);
    else params.delete("q");
    const next = params.toString();
    if (next !== searchParams.toString()) {
      router.replace(next ? `${pathname}?${next}` : pathname, {
        scroll: false,
      });
    }
  }, [debouncedQuery]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const me = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: 60_000,
  });
  const signedIn = Boolean(me.data?.user);

  const apiParams = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    const kinds =
      tab !== "All"
        ? [tab]
        : filters.kinds.length
          ? filters.kinds
          : [];
    if (kinds.length) {
      params.set(
        "types",
        kinds
          .map((k) => KIND_TO_TYPE[k as keyof typeof KIND_TO_TYPE])
          .filter(Boolean)
          .join(","),
      );
    }
    if (filters.levels.length) params.set("level", filters.levels[0]);
    if (filters.techs.length) params.set("tech", filters.techs[0]);
    if (filters.sources.length) params.set("source", filters.sources[0]);
    const date = DATE_TO_PARAM[filters.date];
    if (date) params.set("date", date);
    const personal = filters.personal
      .map((p) => PERSONAL_TO_PARAM[p])
      .filter(Boolean);
    if (personal.length) params.set("personal", personal.join(","));
    params.set(
      "sort",
      sort === "Title A–Z" ? "title" : sort === "Newest" ? "newest" : "relevance",
    );
    params.set("page", String(page));
    params.set("limit", String(PER_PAGE));
    return params;
  }, [debouncedQuery, tab, filters, sort, page]);

  const searchQuery = useQuery({
    queryKey: ["search", apiParams.toString(), signedIn],
    queryFn: ({ signal }) => searchApi.search(apiParams, signal),
    placeholderData: (prev) => prev,
  });
  const categoriesQuery = useQuery({
    queryKey: ["search-categories", signedIn],
    queryFn: ({ signal }) => searchApi.categories(signal),
    staleTime: 5 * 60_000,
  });
  const suggestionsQuery = useQuery({
    queryKey: ["search-suggestions", debouncedQuery, signedIn],
    queryFn: ({ signal }) => searchApi.suggestions(debouncedQuery, signal),
    staleTime: 30_000,
  });

  const recordMutation = useMutation({
    mutationFn: (q: string) =>
      searchApi.recordHistory(q, searchQuery.data?.meta.total),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["search-suggestions"] });
    },
  });

  /** Intentional search only: submit / suggestion click / result open. */
  const recordIntentional = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (!q) return;
      if (signedIn) {
        recordMutation.mutate(q);
      } else {
        setGuestHistory((prev) => {
          const next = [q, ...prev.filter((x) => x !== q)].slice(0, 10);
          try {
            localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
          } catch {
            /* storage unavailable: history stays in-memory */
          }
          return next;
        });
      }
    },
    [signedIn],
  );

  const results = useMemo(
    () => (searchQuery.data?.results ?? []).map(toSearchResult),
    [searchQuery.data],
  );
  const facets = searchQuery.data?.facets.types;
  const total = searchQuery.data?.meta.total ?? 0;
  const pageCount = searchQuery.data?.meta.pageCount ?? 1;

  const toggleFilter = (
    key: "kinds" | "levels" | "techs" | "sources" | "personal",
    value: string,
  ) => {
    setFilters((f) => {
      // Server accepts one level/tech/source at a time (documented);
      // selecting another replaces it instead of silently ignoring.
      if (key === "levels" || key === "techs" || key === "sources") {
        return { ...f, [key]: f[key].includes(value) ? [] : [value] };
      }
      return {
        ...f,
        [key]: f[key].includes(value)
          ? f[key].filter((x) => x !== value)
          : [...f[key], value],
      };
    });
    setPage(1);
  };
  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };
  const resetAll = () => {
    setQuery("");
    setTab("All");
    resetFilters();
  };

  const saveResourceMutation = useMutation({
    mutationFn: (id: string) => searchApi.saveResource(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["search"] });
    },
  });

  const toggleSaved = (result: SearchResult) => {
    setLocalSaved((prev) =>
      prev.includes(result.id)
        ? prev.filter((x) => x !== result.id)
        : [...prev, result.id],
    );
    // Resources have a real save endpoint; other types keep a local
    // bookmark list (labelled in the drawer).
    if (signedIn && result.type === "resource" && !result.saved) {
      saveResourceMutation.mutate(result.id.split(":")[1]);
    }
  };
  const isSaved = (result: SearchResult) =>
    result.saved || localSaved.includes(result.id);

  const applySuggestion = (s: string) => {
    setQuery(s);
    setDebouncedQuery(s.trim());
    setPage(1);
    recordIntentional(s);
  };
  const submitSearch = () => {
    setDebouncedQuery(query.trim());
    setPage(1);
    recordIntentional(query);
  };
  const openPreview = (result: SearchResult) => {
    setPreview(result);
    recordIntentional(debouncedQuery);
  };

  const deleteHistory = async (id: string) => {
    if (signedIn) {
      await searchApi.deleteHistory(id);
      void queryClient.invalidateQueries({ queryKey: ["search-suggestions"] });
    } else {
      setGuestHistory((prev) => {
        const next = prev.filter((x) => x !== id);
        try {
          localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    }
  };
  const clearHistory = async () => {
    if (signedIn) {
      await searchApi.clearHistory();
      void queryClient.invalidateQueries({ queryKey: ["search-suggestions"] });
    } else {
      setGuestHistory([]);
      try {
        localStorage.removeItem(GUEST_HISTORY_KEY);
      } catch {
        /* ignore */
      }
    }
  };

  return {
    query,
    setQuery,
    tab,
    setTab,
    filters,
    setFilters,
    sort,
    setSort,
    grid,
    setGrid,
    results,
    total,
    facets,
    page,
    setPage,
    pageCount,
    perPage: PER_PAGE,
    preview,
    setPreview,
    openPreview,
    inputRef,
    toggleFilter,
    resetFilters,
    resetAll,
    applySuggestion,
    submitSearch,
    toggleSaved,
    isSaved,
    signedIn,
    isLoading: searchQuery.isLoading,
    isFetching: searchQuery.isFetching,
    error: searchQuery.error,
    refetch: searchQuery.refetch,
    categories: categoriesQuery.data,
    suggestions: suggestionsQuery.data?.suggestions ?? [],
    trending: suggestionsQuery.data?.trending ?? [],
    history: signedIn
      ? (suggestionsQuery.data?.history ?? []).map((h) => ({
          id: h.id,
          query: h.query,
        }))
      : guestHistory.map((q) => ({ id: q, query: q })),
    deleteHistory,
    clearHistory,
  };
}
