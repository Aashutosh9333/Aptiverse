"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import { platformSettingsSchema } from "../validation/platformSettings.schema";
import { useSaveSettings } from "./settings-shared";

export function GeneralSettings() {
  const settings = useOperationsStore((s) => s.settings);
  const save = useSaveSettings();
  const [siteName, setSiteName] = useState(settings.siteName);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Card title="General" desc="Platform identity and support contact.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Site name" error={errors.siteName}>
          <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </Field>
        <Field label="Support email" error={errors.supportEmail}>
          <Input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex justify-end">
        <Btn variant="primary" onClick={() => {
          const parsed = platformSettingsSchema.pick({ siteName: true, supportEmail: true })
            .safeParse({ siteName, supportEmail });
          if (!parsed.success) {
            setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
            return;
          }
          setErrors({});
          save({ siteName, supportEmail }, "General settings");
        }}>Save general settings</Btn>
      </div>
    </Card>
  );
}
