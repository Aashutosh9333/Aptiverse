"use client";
import { useState } from "react";
import { Btn, Field, Input, Select, Textarea } from "../components/moderation-ui";
import { temporaryRestrictionSchema } from "../validation/enforcementAction.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function TemporaryRestrictionForm({ onDone }: { onDone: () => void }) {
  const applyRestriction = useModerationStore((s) => s.applyRestriction);
  const [form, setForm] = useState({ target: "Case subject", scope: "Full account", durationDays: 14, reason: "" });
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const parsed = temporaryRestrictionSchema.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    applyRestriction(parsed.data.target, parsed.data.scope, parsed.data.durationDays, parsed.data.reason);
    onDone();
  };
  return (
    <div className="space-y-3">
      <Field label="Target"><Input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Scope"><Select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })}>
          {["Job posting", "Messaging", "Applications", "Full account"].map((s) => <option key={s}>{s}</option>)}
        </Select></Field>
        <Field label="Duration (days, max 90)"><Input type="number" min={1} max={90} value={form.durationDays}
          onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })} /></Field>
      </div>
      <Field label="Reason"><Textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
      {error ? <p className="text-sm text-error-strong">{error}</p> : null}
      <div className="flex gap-2"><Btn variant="danger" onClick={submit}>Apply Restriction</Btn><Btn onClick={onDone}>Cancel</Btn></div>
    </div>
  );
}
