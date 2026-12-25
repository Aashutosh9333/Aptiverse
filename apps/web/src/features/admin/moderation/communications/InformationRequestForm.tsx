"use client";
import { useState } from "react";
import { Btn, Field, Input, Select, Textarea } from "../components/moderation-ui";
import { infoRequestSchema } from "../validation/moderationCase.schema";
import { useModerationStore } from "../store/moderation-ui.store";
export function InformationRequestForm({ onDone }: { onDone: () => void }) {
  const requestInformation = useModerationStore((s) => s.requestInformation);
  const [form, setForm] = useState({ recipient: "Organization" as "Organization" | "Reporter (via protected relay)", subject: "", body: "", dueDate: "" });
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const parsed = infoRequestSchema.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    requestInformation(parsed.data); onDone();
  };
  return (
    <div className="space-y-3">
      <Field label="Recipient">
        <Select value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value as typeof form.recipient })}>
          <option>Organization</option><option>Reporter (via protected relay)</option>
        </Select>
      </Field>
      <Field label="Subject"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Clarification on assessment fee" /></Field>
      <Field label="What information is needed?"><Textarea rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
      <Field label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
      {error ? <p className="text-sm text-error-strong">{error}</p> : null}
      <p className="text-xs text-muted">Sent through the shared P26 Inbox infrastructure. Reporter identity stays protected.</p>
      <div className="flex gap-2"><Btn variant="primary" onClick={submit}>Send Request</Btn><Btn onClick={onDone}>Cancel</Btn></div>
    </div>
  );
}
