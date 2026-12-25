"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingToggleRow, SettingsGroup, useSaveSettings } from "./settings-shared";

export function SecuritySettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  const [timeout, setTimeoutHours] = useState(s.sessionTimeoutHours);
  return (
    <Card title="Security" desc="Admin authentication and session policy (Better Auth).">
      <SettingsGroup>
        <SettingToggleRow label="Require 2FA for admins" desc="TOTP or passkey required for every admin role."
          checked={s.require2faAdmins} onChange={(v) => save({ require2faAdmins: v }, "Security settings", true)} />
        <div className="flex items-end gap-3">
          <div className="w-56">
            <Field label="Session timeout (hours)">
              <Input type="number" min={1} max={720} value={timeout} onChange={(e) => setTimeoutHours(Number(e.target.value))} />
            </Field>
          </div>
          <Btn variant="primary" onClick={() => save({ sessionTimeoutHours: timeout }, "Security settings", true)}>Save security settings</Btn>
        </div>
      </SettingsGroup>
    </Card>
  );
}
