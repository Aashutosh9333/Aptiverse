"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingsGroup, useSaveSettings } from "./settings-shared";

export function ModerationSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  const [threshold, setThreshold] = useState(s.reportThreshold);
  return (
    <Card title="Moderation" desc="Report handling. Enforcement stays human-led.">
      <SettingsGroup>
        <p className="rounded-[10px] bg-surface-subtle px-3 py-2 text-sm text-muted">
          Report volume never auto-hides or auto-suspends. Past the threshold, the
          case priority is raised for human review only.
        </p>
        <div className="flex items-end gap-3">
          <div className="w-48">
            <Field label="Report threshold">
              <Input type="number" min={1} max={100} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
            </Field>
          </div>
          <Btn onClick={() => save({ reportThreshold: threshold }, "Moderation settings")}>Save</Btn>
        </div>
      </SettingsGroup>
    </Card>
  );
}
