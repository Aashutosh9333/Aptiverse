"use client";
import { Search, Sparkles } from "lucide-react";
import { finderModes, finderSources, finderSuggestions } from "../data/resources.mock";

export function OpenResourceFinder({ mode, setMode, finderQuery, setFinderQuery, sources, toggleSource }: {
  mode: string;
  setMode: (mode: string) => void;
  finderQuery: string;
  setFinderQuery: (query: string) => void;
  sources: Set<string>;
  toggleSource: (source: string) => void;
}) {
  return (
    <section className="mt-6 rounded-2xl border border-primary/40 border-l-4 bg-surface p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Open Resource Finder</p>
      <h2 className="mt-1.5 font-display text-xl font-bold">Find the right resource for what you&apos;re learning.</h2>
      <p className="mt-1 text-sm text-muted">Search curated resources or discover relevant free educational materials from supported external sources.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 rounded-[10px] border border-border bg-canvas px-3.5 py-3 text-sm">
          <Search size={17} className="shrink-0 text-muted" />
          <input value={finderQuery} onChange={(e) => setFinderQuery(e.target.value)}
            placeholder="Find free resources to learn React, PostgreSQL, system design..."
            className="w-full bg-transparent outline-none placeholder:text-muted" />
        </label>
        <button className="flex items-center justify-center gap-2 rounded-[10px] bg-primary-filled px-5 py-3 text-sm font-semibold text-white hover:bg-primary-strong">
          <Sparkles size={16} />Find Resources
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {finderModes.map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`rounded-lg px-3 py-1.5 font-medium ${mode === m ? "bg-pill font-semibold text-primary-strong" : "text-muted hover:text-ink"}`}>{m}</button>
        ))}
        <span className="mx-1 hidden h-4 w-px bg-border sm:block" />
        {finderSuggestions.map((s) => (
          <button key={s} onClick={() => setFinderQuery(s)} className="rounded-full border border-border bg-canvas px-3 py-1 text-xs font-medium text-muted hover:border-primary hover:text-ink">{s}</button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="font-medium text-muted">Search across:</span>
        {finderSources.map((s) => (
          <label key={s} className="flex cursor-pointer items-center gap-1.5 font-medium">
            <input type="checkbox" checked={sources.has(s)} className="h-4 w-4 accent-[#4A58E8]"
              onChange={() => toggleSource(s)} />
            {s}
          </label>
        ))}
        <button className="ml-auto font-semibold text-primary">Advanced Search</button>
      </div>
      {mode === "Discover on Web" ? (
        <p className="mt-3 rounded-xl bg-warning-soft px-4 py-2.5 text-sm text-warning-strong">
          External discovery runs through supported sources with review — results are never fabricated. Showing curated library matches for now.
        </p>
      ) : null}
    </section>
  );
}
