"use client";
import { LayoutGrid, List } from "lucide-react";
import type { SearchResult } from "../types/search.types";
import { SearchResultCard } from "./SearchResultCard";

interface Props {
  results: SearchResult[];
  total: number;
  query: string;
  sort: string;
  onSort: (s: string) => void;
  grid: boolean;
  onGrid: (g: boolean) => void;
  isSaved: (r: SearchResult) => boolean;
  onToggleSaved: (r: SearchResult) => void;
  onPreview: (r: SearchResult) => void;
  onResetAll: () => void;
  page: number;
  pageCount: number;
  perPage: number;
  onPage: (p: number) => void;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function SearchResults(p: Props) {
  const from = p.total === 0 ? 0 : (p.page - 1) * p.perPage + 1;
  const to = Math.min(p.total, p.page * p.perPage);
  return (
    <section aria-label="Search results">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <b>{p.total} results</b>
          {p.query ? <> for “{p.query}”</> : null}
        </p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm">
            Sort by:
            <select
              value={p.sort}
              onChange={(e) => p.onSort(e.target.value)}
              aria-label="Sort results"
              className="bg-transparent font-semibold outline-none"
            >
              <option>Relevance</option>
              <option>Title A–Z</option>
              <option>Newest</option>
            </select>
          </label>
          <div className="flex rounded-[10px] border border-border bg-surface p-1">
            <button onClick={() => p.onGrid(true)} aria-label="Grid view" aria-pressed={p.grid} className={`rounded-lg p-2 ${p.grid ? "bg-pill text-primary-strong" : "text-muted"}`}>
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => p.onGrid(false)} aria-label="List view" aria-pressed={!p.grid} className={`rounded-lg p-2 ${!p.grid ? "bg-pill text-primary-strong" : "text-muted"}`}>
              <List size={16} />
            </button>
          </div>
        </div>
      </div>
      {p.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading search results">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-surface-subtle" />
          ))}
        </div>
      ) : p.error ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center" role="alert">
          <p className="font-display text-lg font-bold">Search unavailable</p>
          <p className="mt-1 text-sm text-muted">{p.error.message}</p>
          <button onClick={p.onRetry} className="mt-4 rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white">
            Retry
          </button>
        </div>
      ) : p.total === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold">No results found</p>
          <p className="mt-1 text-sm text-muted">Try a different keyword or reset filters.</p>
          <button onClick={p.onResetAll} className="mt-4 rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white">
            Reset Search
          </button>
        </div>
      ) : (
        <div className={p.grid ? "grid gap-3 md:grid-cols-2" : "space-y-3"}>
          {p.results.map((r) => (
            <SearchResultCard
              key={r.id}
              result={r}
              query={p.query}
              saved={p.isSaved(r)}
              onToggleSaved={p.onToggleSaved}
              onPreview={p.onPreview}
            />
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>Showing {from}–{to} of {p.total} results</span>
        <span className="flex items-center gap-1">
          <button
            disabled={p.page <= 1}
            onClick={() => p.onPage(p.page - 1)}
            className="rounded-lg border border-border bg-surface px-3 py-2 font-medium disabled:opacity-50"
          >
            Previous
          </button>
          {Array.from({ length: Math.min(p.pageCount, 10) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => p.onPage(n)}
              aria-current={p.page === n ? "page" : undefined}
              className={`rounded-lg px-3 py-2 ${p.page === n ? "bg-primary-filled font-semibold text-white" : ""}`}
            >
              {n}
            </button>
          ))}
          <button
            disabled={p.page >= p.pageCount}
            onClick={() => p.onPage(p.page + 1)}
            className="rounded-lg border border-border bg-surface px-3 py-2 font-medium disabled:opacity-50"
          >
            Next
          </button>
        </span>
      </div>
    </section>
  );
}
