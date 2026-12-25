"use client";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { researchTags } from "../../data/research.mock";
import { Btn, inputCls } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function PaperFilters() {
  const filters = useResearchStore((s) => s.filters);
  const setFilters = useResearchStore((s) => s.setFilters);
  const [open, setOpen] = useState(false);
  const active = (filters.status !== "all" ? 1 : 0) + (filters.tag !== "all" ? 1 : 0) + (filters.pdfOnly ? 1 : 0);
  return (
    <div className="relative">
      <Btn onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <SlidersHorizontal aria-hidden className="h-4 w-4" />Filters{active ? ` (${active})` : ""}
      </Btn>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-64 space-y-3 rounded-xl border border-border bg-surface p-4 shadow-xl">
          <label className="block space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Reading status</span>
            <select className={inputCls} value={filters.status}
              onChange={(e) => setFilters({ status: e.target.value as typeof filters.status })}>
              <option value="all">All statuses</option><option value="unread">Unread</option>
              <option value="reading">Reading</option><option value="completed">Completed</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Tag</span>
            <select className={inputCls} value={filters.tag} onChange={(e) => setFilters({ tag: e.target.value })}>
              <option value="all">All tags</option>
              {researchTags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={filters.pdfOnly} onChange={(e) => setFilters({ pdfOnly: e.target.checked })}
              className="h-4 w-4 accent-primary-filled" />
            PDF available only
          </label>
          <Btn variant="soft" className="w-full" onClick={() => { setFilters({ status: "all", tag: "all", pdfOnly: false }); setOpen(false); }}>
            Clear filters
          </Btn>
        </div>
      ) : null}
    </div>
  );
}
