"use client";
import { useState } from "react";
import { Card, Btn } from "../components/moderation-ui";
import { PolicyReferencePicker } from "../policies/PolicyReferencePicker";
import { useModerationStore } from "../store/moderation-ui.store";
export function ApplicablePolicies() {
  const policies = useModerationStore((s) => s.policies);
  const openDrawer = useModerationStore((s) => s.openDrawer);
  const [picking, setPicking] = useState(false);
  return (
    <Card title="Applicable Policies" action={<button className="text-sm font-semibold text-primary-strong hover:underline" onClick={() => setPicking((v) => !v)}>Add Policy Reference</button>}>
      {picking ? <PolicyReferencePicker onDone={() => setPicking(false)} /> : null}
      <ul className="space-y-2.5">
        {policies.map((p) => (
          <li key={p.code} className="flex items-start justify-between gap-2 rounded-xl border border-border p-3">
            <div>
              <p className="text-xs font-semibold text-muted">{p.code}</p>
              <p className="text-sm font-medium text-ink">{p.title} <span className="text-muted">({p.version})</span></p>
            </div>
            <Btn onClick={() => openDrawer("policy", p.code)}>View Policy</Btn>
          </li>
        ))}
      </ul>
    </Card>
  );
}
