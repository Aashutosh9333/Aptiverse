"use client";
import { useState } from "react";
import { Btn, DialogShell, Field, Input, Select, Textarea } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

/** Production changes go through confirmation + audit, never silently. */
export function ProductionChangeDialog() {
  const open = useOperationsStore((s) => s.productionChangeOpen);
  const setOpen = useOperationsStore((s) => s.setProductionChangeOpen);
  const setToast = useOperationsStore((s) => s.setToast);
  const [kind, setKind] = useState("Feature flag rollout");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  if (!open) return null;

  return (
    <DialogShell title="Production Change" desc="Describe the change. It requires recent authentication and is written to the audit log." onClose={() => setOpen(false)}>
      <div className="space-y-4">
        <Field label="Change type">
          <Select value={kind} onChange={(e) => setKind(e.target.value)}>
            {["Feature flag rollout", "Rate-limit policy", "Maintenance window", "Platform setting", "Emergency mitigation"].map((k) => <option key={k}>{k}</option>)}
          </Select>
        </Field>
        <Field label="Summary" error={error}>
          <Textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What changes, for whom, and how it rolls back…" />
        </Field>
        <Field label="Environment">
          <Input value="Production" disabled />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={() => setOpen(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={() => {
            if (summary.trim().length < 15) { setError("Summarize the change and rollback plan (min 15 characters)."); return; }
            setOpen(false);
            setOpen(false);
            setToast("Production changes are made in Feature Flags, Platform Settings or Incidents — each is MFA/recent-auth gated and audited. No generic apply exists.");
            setSummary("");
          }}>Continue</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
