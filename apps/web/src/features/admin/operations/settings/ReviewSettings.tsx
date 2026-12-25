"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { useSaveSettings } from "./settings-shared";

export function ReviewSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  const [sla, setSla] = useState(s.reviewSlaHours);
  return (
    <Card title="Engineering Reviews" desc="Reviewer assignment and evidence issuance rules.">
      <div className="flex items-end gap-3">
        <div className="w-56">
          <Field label="Review SLA (hours)">
            <Input type="number" min={1} max={336} value={sla} onChange={(e) => setSla(Number(e.target.value))} />
          </Field>
        </div>
        <Btn variant="primary" onClick={() => save({ reviewSlaHours: sla }, "Review settings")}>Save review settings</Btn>
      </div>
      <p className="mt-3 text-xs text-muted">Self-review is always blocked and evidence is issued exactly once — these are invariants, not settings.</p>
    </Card>
  );
}
