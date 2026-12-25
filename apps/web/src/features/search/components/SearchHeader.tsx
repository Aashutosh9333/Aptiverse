"use client";
import { useState, type RefObject } from "react";
import { Clock, Search, TrendingUp, X } from "lucide-react";

interface Props {
  query: string;
  onQuery: (q: string) => void;
  onSubmit: () => void;
  onSuggestion: (s: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  suggestions: { title: string }[];
  history: { id: string; query: string }[];
  trending: { query: string; count: number }[];
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
}

export function SearchHeader(p: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = [
    ...p.suggestions.map((s) => s.title),
    ...p.history.map((h) => h.query),
  ].filter((v, i, a) => a.indexOf(v) === i);

  const pick = (value: string) => {
    setOpen(false);
    setActive(-1);
    p.onSuggestion(value);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight">Search Aptiverse</h1>
        <p className="mt-1 text-sm text-muted">Discover learning paths, lessons, resources and contribution tasks across Aptiverse. Projects and jobs search arrives with those modules.</p>
      </div>
      <div className="relative">
        <form
          className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-2"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(false);
            p.onSubmit();
          }}
        >
          <Search size={20} className="ml-2 shrink-0 text-muted" />
          <input
            ref={p.inputRef}
            value={p.query}
            onChange={(e) => {
              p.onQuery(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setOpen(true);
                setActive((a) => Math.min(a + 1, options.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, -1));
              } else if (e.key === "Enter" && active >= 0 && options[active]) {
                e.preventDefault();
                pick(options[active]);
              } else if (e.key === "Escape") {
                setOpen(false);
                setActive(-1);
              }
            }}
            aria-label="Search Aptiverse"
            role="combobox"
            aria-expanded={open && options.length > 0}
            aria-controls="search-suggestions"
            placeholder="Search paths, lessons, resources, tasks…"
            className="min-w-0 flex-1 bg-transparent py-2 outline-none"
          />
          {p.query ? (
            <button type="button" onClick={() => p.onQuery("")} aria-label="Clear search" className="text-muted">
              <X size={18} />
            </button>
          ) : null}
          <kbd className="hidden rounded-md border border-border bg-surface-subtle px-2 py-1 text-xs text-muted sm:block">Ctrl + K</kbd>
          <button className="rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white">Search</button>
        </form>
        {open && options.length > 0 ? (
          <ul
            id="search-suggestions"
            role="listbox"
            aria-label="Search suggestions"
            className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-border bg-surface shadow-lg"
          >
            {options.map((option, i) => (
              <li key={option}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(option)}
                  className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm ${i === active ? "bg-pill" : ""}`}
                >
                  <Search size={14} className="shrink-0 text-muted" /> {option}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {p.history.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1 text-muted"><Clock size={14} /> Recent:</span>
          {p.history.slice(0, 6).map((h) => (
            <span key={h.id} className="flex items-center gap-1 rounded-full border border-border bg-surface py-1.5 pl-3 pr-1.5 font-medium">
              <button onClick={() => p.onSuggestion(h.query)}>{h.query}</button>
              <button
                onClick={() => p.onDeleteHistory(h.id)}
                aria-label={`Remove ${h.query} from search history`}
                className="text-muted hover:text-ink"
              >
                <X size={13} />
              </button>
            </span>
          ))}
          <button onClick={p.onClearHistory} className="font-medium text-primary">Clear all</button>
        </div>
      ) : null}
      {p.trending.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1 text-muted"><TrendingUp size={14} /> Trending:</span>
          {p.trending.map((t) => (
            <button
              key={t.query}
              onClick={() => p.onSuggestion(t.query)}
              className="rounded-full border border-border bg-surface px-3 py-1.5 font-medium hover:border-primary"
            >
              {t.query}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
