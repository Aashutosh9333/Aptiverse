"use client";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { messagingApi } from "../services/messaging.api";
import { useInboxStore } from "../store/inbox-ui.store";
import type { SearchHit } from "../types/messaging.types";
import { formatMessageTimestamp } from "../utils/format";
import { iconBtn, input } from "../components/inbox-ui";

// Private search: the API only searches conversations the caller
// participates in (never the B01 public index), deleted messages excluded.
function highlight(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-warning-soft px-0.5 text-warning-strong">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function MessageSearchPanel() {
  const s = useInboxStore();
  const [scope, setScope] = useState<"conversation" | "global">(
    s.searchMode === "global" ? "global" : "conversation");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    if (s.searchMode) setScope(s.searchMode);
  }, [s.searchMode]);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);
  const search = useInfiniteQuery({
    queryKey: ["messaging", "search", scope, s.activeId, debounced],
    enabled: Boolean(s.searchMode) && debounced.length >= 2,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => messagingApi.search({
      q: debounced,
      conversationId: scope === "conversation" ? s.activeId ?? undefined : undefined,
      cursor: pageParam, limit: 30,
    }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  if (!s.searchMode) return null;
  const hits: SearchHit[] = search.data?.pages.flatMap((p) => p.items) ?? [];
  const cls = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`;
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label="Search messages">
      <div className="mx-auto max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            {scope === "global" ? "Search All Messages" : "Search Messages"}
          </h2>
          <button className={iconBtn} aria-label="Close search" onClick={() => s.set({ searchMode: null })}><X size={18} /></button>
        </div>
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            autoFocus className={`${input} pl-9`} placeholder="Search message text, files, people…"
            value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search messages"
          />
        </label>
        <div className="mt-3 flex gap-1.5" role="tablist" aria-label="Search scope">
          <button role="tab" aria-selected={scope === "conversation"} className={cls(scope === "conversation")} onClick={() => setScope("conversation")}>
            This conversation
          </button>
          <button role="tab" aria-selected={scope === "global"} className={cls(scope === "global")} onClick={() => setScope("global")}>
            All conversations
          </button>
        </div>
        <div className="mt-3">
          {debounced.length < 2 ? (
            <p className="py-6 text-center text-sm text-muted">Type at least 2 characters to search messages.</p>
          ) : search.isLoading ? (
            <p className="py-6 text-center text-sm text-muted">Searching…</p>
          ) : search.isError ? (
            <p className="py-6 text-center text-sm text-error-strong">
              {search.error instanceof Error ? search.error.message : "Search failed."}
            </p>
          ) : hits.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No messages match “{debounced}”.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted">{hits.length} result{hits.length === 1 ? "" : "s"}</p>
              {hits.map((hit) => (
                <button
                  key={hit.messageId}
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-left hover:bg-surface-subtle"
                  onClick={() => {
                    s.selectConversation(hit.conversationId);
                    s.set({ searchMode: null, highlightMessageId: hit.messageId, filter: "all" });
                  }}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-bold text-ink">{hit.conversationTitle || hit.conversationType}</span>
                    <span className="shrink-0 text-[11px] text-muted">{formatMessageTimestamp(hit.createdAt)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    <strong className="text-ink">{hit.sender?.name ?? "System"}:</strong>{" "}
                    {highlight(hit.snippet || hit.fileName || "", debounced)}
                  </span>
                </button>
              ))}
              {search.hasNextPage && (
                <button
                  className="w-full rounded-[10px] border border-border px-3 py-2 text-sm font-semibold text-primary-strong hover:bg-surface-subtle disabled:opacity-50"
                  disabled={search.isFetchingNextPage}
                  onClick={() => void search.fetchNextPage()}
                >
                  {search.isFetchingNextPage ? "Loading…" : "Load more results"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
