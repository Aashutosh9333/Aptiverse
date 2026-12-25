"use client";
import { Btn, Card, Field, inputCls } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function PrivacySettings() {
  const settings = useInstitutionStore((s) => s.settings);
  const updateSettings = useInstitutionStore((s) => s.updateSettings);
  const saveSettings = useInstitutionStore((s) => s.saveSettings);
  const fields: { key: keyof typeof settings; label: string; options?: string[] }[] = [
    { key: "studentVisibility", label: "Student progress visibility", options: ["Department only", "Cohort instructors only", "Institution administrators"] },
    { key: "dataRetention", label: "Data retention", options: ["1 academic year", "3 academic years", "5 academic years"] }
  ];
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Privacy Settings</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <Field key={f.key} label={f.label}>
            {f.options ? (
              <select value={settings[f.key]} onChange={(e) => updateSettings({ [f.key]: e.target.value })} className={inputCls}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
            ) : (
              <input value={settings[f.key]} onChange={(e) => updateSettings({ [f.key]: e.target.value })} className={inputCls} />
            )}
          </Field>
        ))}
      </div>
      <Btn variant="primary" className="mt-4" onClick={saveSettings}>{"Save changes"}</Btn>
    </Card>
  );
}
