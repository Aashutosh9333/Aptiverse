"use client";
import { Bell } from "lucide-react";
import { SearchHeader } from "./components/SearchHeader";
import { SearchTabs } from "./components/SearchTabs";
import { SearchFilters } from "./components/SearchFilters";
import { SearchResults } from "./components/SearchResults";
import { SearchResultDrawer } from "./drawers/SearchResultDrawer";
import { SaveSearchDialog } from "./dialogs/SaveSearchDialog";
import { useGlobalSearch } from "./hooks/useGlobalSearch";
import { useSavedSearches } from "./hooks/useSavedSearches";

// P13 Search Aptiverse — composition only. Real PostgreSQL FTS via
// /api/v1/search (B01); tab counts are server facets. Save Alert stays
// local-only and labelled until an alerts backend exists.
export function GlobalSearch() {
  const s = useGlobalSearch();
  const alerts = useSavedSearches();
  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <SearchHeader
        query={s.query}
        onQuery={(q) => {
          s.setQuery(q);
          s.setPage(1);
        }}
        onSubmit={s.submitSearch}
        onSuggestion={s.applySuggestion}
        inputRef={s.inputRef}
        suggestions={s.suggestions}
        history={s.history}
        trending={s.trending}
        onDeleteHistory={(id) => void s.deleteHistory(id)}
        onClearHistory={() => void s.clearHistory()}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <SearchTabs
            tab={s.tab}
            facets={s.facets}
            onTab={(t) => {
              s.setTab(t);
              s.setPage(1);
            }}
          />
        </div>
        <button
          onClick={() => alerts.setOpen(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-semibold"
        >
          <Bell size={15} /> Save Alert{alerts.alerts.length ? ` (${alerts.alerts.length})` : ""}
        </button>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[260px_1fr]">
        <SearchFilters
          filters={s.filters}
          onToggle={s.toggleFilter}
          onDate={(d) => {
            s.setFilters({ ...s.filters, date: d });
            s.setPage(1);
          }}
          onReset={s.resetFilters}
          categories={s.categories}
          signedIn={s.signedIn}
        />
        <SearchResults
          results={s.results}
          total={s.total}
          query={s.query.trim()}
          sort={s.sort}
          onSort={(v) => {
            s.setSort(v);
            s.setPage(1);
          }}
          grid={s.grid}
          onGrid={s.setGrid}
          isSaved={s.isSaved}
          onToggleSaved={s.toggleSaved}
          onPreview={s.openPreview}
          onResetAll={s.resetAll}
          page={s.page}
          pageCount={s.pageCount}
          perPage={s.perPage}
          onPage={s.setPage}
          isLoading={s.isLoading}
          error={s.error}
          onRetry={() => void s.refetch()}
        />
      </div>
      <SearchResultDrawer
        result={s.preview}
        saved={s.preview ? s.isSaved(s.preview) : false}
        onToggleSaved={s.toggleSaved}
        onClose={() => s.setPreview(null)}
      />
      <SaveSearchDialog
        open={alerts.open}
        query={s.query}
        alerts={alerts.alerts}
        onClose={() => alerts.setOpen(false)}
        onSave={alerts.saveAlert}
      />
    </div>
  );
}
