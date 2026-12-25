"use client";
import { Card } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { SettingToggleRow, SettingsGroup, useSaveSettings } from "./settings-shared";

export function RegistrationSettings() {
  const s = useOperationsStore((st) => st.settings);
  const save = useSaveSettings();
  return (
    <Card title="Registration" desc="Guest-first entry stays the default; accounts unlock saving and publishing.">
      <SettingsGroup>
        <SettingToggleRow label="Registrations open" desc="Allow new account creation."
          checked={s.registrationsOpen} onChange={(v) => save({ registrationsOpen: v }, "Registration settings", true)} />
        <SettingToggleRow label="Require email verification" desc="Verify email before publishing or applying."
          checked={s.requireEmailVerification} onChange={(v) => save({ requireEmailVerification: v }, "Registration settings")} />
        <SettingToggleRow label="Guest mode" desc="Anonymous guests can practise and draft before sign-up."
          checked={s.guestMode} onChange={(v) => save({ guestMode: v }, "Registration settings", true)} />
      </SettingsGroup>
    </Card>
  );
}
