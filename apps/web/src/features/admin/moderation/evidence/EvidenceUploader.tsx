"use client";
import { useState } from "react";
import { Btn, Field, Input, Select, Textarea } from "../components/moderation-ui";
import { evidenceSchema } from "../validation/evidence.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function EvidenceUploader({ onDone }: { onDone: () => void }) {
  const addEvidence = useModerationStore((s) => s.addEvidence);
  const [form, setForm] = useState({ title: "", type: "Document / PDF", source: "", description: "" });
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const parsed = evidenceSchema.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    addEvidence(parsed.data); onDone();
  };
  return (
    <div className="mb-4 space-y-3 rounded-xl border border-border bg-surface-subtle p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Organization response" /></Field>
        <Field label="Type"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          {["Platform Snapshot", "Document / PDF", "Image", "Communication Record", "System Log"].map((t) => <option key={t}>{t}</option>)}
        </Select></Field>
        <Field label="Source"><Input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Reporter A / Organization / Aptiverse" /></Field>
      </div>
      <Field label="Description"><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
      {error ? <p className="text-sm text-error-strong">{error}</p> : null}
      <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Add Evidence Record</Btn><Btn onClick={onDone}>Cancel</Btn></div>
      <p className="text-xs text-muted">Evidence is recorded server-side with a SHA-256 integrity hash and restricted visibility. File attachments are metadata/snapshot only.</p>
    </div>
  );
}
