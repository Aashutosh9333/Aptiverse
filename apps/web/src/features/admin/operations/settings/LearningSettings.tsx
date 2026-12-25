"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingToggleRow, SettingsGroup, useSaveSettings } from "./settings-shared";

export function LearningSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  const [claims, setClaims] = useState(s.maxActiveClaims);
  return (
    <Card title="Learning" desc="Curriculum publishing and contribution rules.">
      <SettingsGroup>
        <SettingToggleRow label="Lesson review required" desc="Human approval before any lesson reaches learners."
          checked={s.lessonReviewRequired} onChange={(v) => save({ lessonReviewRequired: v }, "Learning settings", true)} />
        <div className="flex items-end gap-3">
          <div className="w-48">
            <Field label="Max active task claims (beginners)">
              <Input type="number" min={1} max={20} value={claims} onChange={(e) => setClaims(Number(e.target.value))} />
            </Field>
          </div>
          <Btn onClick={() => save({ maxActiveClaims: claims }, "Learning settings")}>Save</Btn>
        </div>
      </SettingsGroup>
    </Card>
  );
}
