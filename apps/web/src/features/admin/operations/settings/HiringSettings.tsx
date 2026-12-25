"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingToggleRow, SettingsGroup, useSaveSettings } from "./settings-shared";

export function HiringSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  return (
    <Card title="Career & Hiring" desc="Employer trust and listing quality controls.">
      <SettingsGroup>
        <SettingToggleRow label="Employer verification required" desc="Only verified organizations can publish jobs."
          checked={s.employerVerification} onChange={(v) => save({ employerVerification: v }, "Hiring settings", true)} />
        <SettingToggleRow label="Job posting approval" desc="Manually approve every listing before it goes live."
          checked={s.jobPostingApproval} onChange={(v) => save({ jobPostingApproval: v }, "Hiring settings")} />
      </SettingsGroup>
    </Card>
  );
}
