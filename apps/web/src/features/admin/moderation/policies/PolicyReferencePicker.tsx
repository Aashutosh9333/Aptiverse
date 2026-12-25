"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
import type { PolicyRef } from "../types/moderationCase.types";

/** Policy catalog from the server taxonomy. */
export function PolicyReferencePicker({ onDone }: { onDone: () => void }) {
  const policies = useModerationStore((s) => s.policies);
  const addPolicy = useModerationStore((s) => s.addPolicy);
  const [catalog, setCatalog] = useState<PolicyRef[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ items: Array<{ code: string; title: string; version: string; summary: string }> }>(
      "/api/v1/admin/moderation/policies",
    ).then(({ items }) => setCatalog(items.map((p) => ({
      id: p.code, code: p.code, title: p.title, version: p.version,
      summary: p.summary, body: [p.summary],
    })))).catch(() => setError("Could not load the policy catalog."));
  }, []);
  const available = catalog.filter((p) => !policies.some((x) => x.code === p.code));
  return (
    <div className="mb-3 space-y-2 rounded-xl border border-border bg-surface-subtle p-3">
      {error ? <p className="text-sm text-error-strong">{error}</p> : null}
      {!error && available.length === 0
        ? <p className="text-sm text-muted">All catalog policies are already referenced.</p> : null}
      {available.map((p) => (
        <div key={p.code} className="flex items-center justify-between gap-2 text-sm">
          <span className="text-ink"><span className="font-semibold">{p.code}</span> {p.title} ({p.version})</span>
          <Btn onClick={() => { addPolicy(p); onDone(); }}>Add</Btn>
        </div>
      ))}
    </div>
  );
}
