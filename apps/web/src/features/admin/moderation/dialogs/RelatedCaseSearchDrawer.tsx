"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Drawer, Btn, Input, Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";

interface QueueCase { id: string; publicId: string; title: string; category: string; status: string }

/** Live queue search (bounded, permission-filtered server-side). */
export function RelatedCaseSearchDrawer() {
  const drawer = useModerationStore((s) => s.drawer);
  const close = useModerationStore((s) => s.closeOverlays);
  const rawId = useModerationStore((s) => s.rawId);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<QueueCase[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (drawer !== "related") return;
    const t = setTimeout(() => {
      api<{ items: QueueCase[] }>(
        `/api/v1/admin/moderation/queue?limit=25${query ? `&q=${encodeURIComponent(query)}` : ""}`,
      ).then(({ items }) => { setResults(items.filter((c) => c.id !== rawId)); setError(""); })
        .catch(() => setError("Could not search the queue for your role."));
    }, 300);
    return () => clearTimeout(t);
  }, [drawer, query, rawId]);
  if (drawer !== "related") return null;
  return (
    <Drawer title="Search Related Cases" onClose={close}>
      <div className="space-y-3">
        <Input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by case ID, title or category…" aria-label="Search related cases" />
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        {!error && results.length === 0 ? <p className="text-sm text-muted">No matching cases.</p> : null}
        {results.map((c) => (
          <article key={c.id} className="rounded-xl border border-border p-3.5 text-sm">
            <p className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-ink">{c.publicId}</span><Badge tone="muted">{c.status}</Badge>
            </p>
            <p className="mt-0.5 text-muted">{c.title} · {c.category}</p>
            <div className="mt-2 flex gap-2">
              <Btn onClick={() => { window.location.href = `/admin/reports/${c.publicId}`; }}>Open Case</Btn>
            </div>
          </article>
        ))}
        <p className="text-xs text-muted">Reporter identity and private details stay redacted per your role.</p>
      </div>
    </Drawer>
  );
}
