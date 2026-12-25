import { API_ROUTES } from "@aptiverse/api-contracts";
import type { SearchResponse } from "@aptiverse/types";
import { api } from "@/lib/api";
import type {
  SearchCategories,
  SearchHistoryItem,
  SearchSuggestions,
} from "../types/search.types";

/** Real B01 search API. TanStack Query owns caching/cancellation. */
export const searchApi = {
  search: (params: URLSearchParams, signal?: AbortSignal) =>
    api<SearchResponse>(`${API_ROUTES.search}?${params.toString()}`, { signal }),
  suggestions: (q: string, signal?: AbortSignal) =>
    api<SearchSuggestions>(
      `${API_ROUTES.searchSuggestions}?q=${encodeURIComponent(q)}&limit=8`,
      { signal },
    ),
  categories: (signal?: AbortSignal) =>
    api<SearchCategories>(API_ROUTES.searchCategories, { signal }),
  history: (signal?: AbortSignal) =>
    api<{ items: SearchHistoryItem[] }>(API_ROUTES.searchHistory, { signal }),
  recordHistory: (query: string, resultCount?: number) =>
    api(API_ROUTES.searchHistory, {
      method: "POST",
      body: JSON.stringify({ query, resultCount }),
    }),
  deleteHistory: (id: string) =>
    api(API_ROUTES.searchHistoryItem(id), { method: "DELETE" }),
  clearHistory: () => api(API_ROUTES.searchHistory, { method: "DELETE" }),
  saveResource: (id: string) =>
    api(API_ROUTES.resourceSave(id), { method: "POST", body: "{}" }),
};
