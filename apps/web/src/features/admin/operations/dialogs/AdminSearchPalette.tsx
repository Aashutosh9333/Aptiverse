"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminViewId } from "../types/operations.types";

/** State P30-W: administrative command palette (Ctrl+K within the page). */
export function AdminSearchPalette() {
  const open = useOperationsStore((s) => s.paletteOpen);
  const setOpen = useOperationsStore((s) => s.setPaletteOpen);
  const setView = useOperationsStore((s) => s.setView);
  const users = useOperationsStore((s) => s.users);
  const cases = useOperationsStore((s) => s.cases);
  const audit = useOperationsStore((s) => s.audit);
  const flags = useOperationsStore((s) => s.flags);
  const tickets = useOperationsStore((s) => s.tickets);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { setQuery(""); inputRef.current?.focus(); } }, [open ]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all: { label: string; hint: string; view: AdminViewId }[] = [
      ...users.map((u) => ({ label: `${u.name} · ${u.id}`, hint: `User — ${u.role}`, view: "users" as AdminViewId })),
      ...cases.map((c) => ({ label: `${c.id} · ${c.title}`, hint: `Moderation — ${c.priority}`, view: "moderation" as AdminViewId })),
      ...flags.map((f) => ({ label: f.key, hint: `Feature flag — ${f.name}`, view: "feature-flags" as AdminViewId })),
      ...tickets.map((t) => ({ label: `${t.id} · ${t.subject}`, hint: "Support ticket", view: "support" as AdminViewId })),
      ...audit.slice(0, 8).map((e) => ({ label: `${e.action} · ${e.target}`, hint: `Audit — ${e.actor}`, view: "audit-logs" as AdminViewId })),
      { label: "Platform settings", hint: "Configuration", view: "platform-settings" as AdminViewId },
      { label: "System health", hint: "Infrastructure", view: "system-health" as AdminViewId },
      { label: "Roles & permissions", hint: "Configuration", view: "roles" as AdminViewId },
    ];
    return q ? all.filter((r) => `${r.label} ${r.hint}`.toLowerCase().includes(q)).slice(0, 10) : all.slice(0, 8);
  }, [query, users, cases, flags, tickets, audit]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Administrative search"
      onClick={() => setOpen(false)}>
      <div className="w-full max-w-lg rounded-2xl bg-surface shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search size={18} className="text-muted" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users, cases, logs, settings…"
            className="flex-1 bg-transparent text-sm text-ink outline-none"
            onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} />
          <kbd className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">No matches in loaded admin data.</li>
          ) : results.map((r, i) => (
            <li key={`${r.label}-${i}`}>
              <button onClick={() => { setView(r.view); setOpen(false); }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-surface-subtle">
                <span className="text-sm font-medium text-ink">{r.label}</span>
                <span className="shrink-0 text-xs text-muted">{r.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
