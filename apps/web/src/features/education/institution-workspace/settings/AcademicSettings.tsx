"use client";
import { Btn, Card, Field, inputCls } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AcademicSettings() {
  const settings = useInstitutionStore((s) => s.settings);
  const updateSettings = useInstitutionStore((s) => s.updateSettings);
  const saveSettings = useInstitutionStore((s) => s.saveSettings);
  const fields: { key: keyof typeof settings; label: string; options?: string[] }[] = [
    { key: "academicYear", label: "Academic year", options: ["2025–2026", "2026–2027", "2027–2028"] },
    { key: "semester", label: "Current semester", options: ["Semester 1", "Semester 2"] }
  ];
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Academic Settings</h2>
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
