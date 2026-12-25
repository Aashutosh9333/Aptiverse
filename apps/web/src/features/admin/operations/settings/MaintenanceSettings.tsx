"use client";
import { useState } from "react";
import { Btn, Card, Field, Textarea } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingToggleRow, SettingsGroup, useSaveSettings } from "./settings-shared";

export function MaintenanceSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  const [message, setMessage] = useState(s.maintenanceMessage);
  return (
    <Card title="Maintenance" desc="Maintenance mode shows a banner and pauses writes. Always a production change.">
      <SettingsGroup>
        <SettingToggleRow label="Maintenance mode" desc="Pause non-admin writes platform-wide. Admin, auth and appeals stay available."
          checked={s.maintenanceMode} onChange={(v) => save({ maintenanceMode: v, maintenanceMessage: message }, "Maintenance mode", true)} />
        <Field label="Banner message">
          <Textarea rows={2} maxLength={280} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Btn onClick={() => save({ maintenanceMessage: message }, "Maintenance message")}>Save message</Btn>
        </div>
      </SettingsGroup>
    </Card>
  );
}
