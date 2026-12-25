"use client";
import { useEffect, useState } from "react";
import { AtSign } from "lucide-react";
import { useMentionSuggestions } from "../../hooks/useCommunity";
export function MentionSelector({ onInsert }: { onInsert: (snippet: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);
  const { users, isLoading } = useMentionSuggestions(open ? debounced : "");
  return (
    <span className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label="Mention a member"
        className="rounded-md p-1.5 text-muted hover:bg-surface-subtle hover:text-ink"><AtSign size={16} /></button>
      {open ? (
        <span className="absolute bottom-full left-0 z-20 mb-1 block w-64 rounded-xl border border-border bg-surface p-2 shadow-lg">
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search members…" aria-label="Search members to mention"
            className="mb-1 w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary" />
          {isLoading ? <span className="block px-2 py-1.5 text-sm text-muted">Searching…</span> : null}
          {!isLoading && debounced && users.length === 0
            ? <span className="block px-2 py-1.5 text-sm text-muted">No members match.</span> : null}
          {!debounced
            ? <span className="block px-2 py-1.5 text-sm text-muted">Type a name or handle.</span> : null}
          {users.map((u) => (
            <button key={u.id} type="button" className="block w-full rounded-lg px-2 py-1.5 text-left text-sm text-ink hover:bg-surface-subtle"
              onClick={() => { onInsert(`@${u.handle ?? u.name.replace(/\s+/g, "")} `); setOpen(false); setQuery(""); }}>
              {u.name} {u.handle ? <span className="text-xs text-muted">@{u.handle}</span> : null}
            </button>
          ))}
        </span>
      ) : null}
    </span>
  );
}
