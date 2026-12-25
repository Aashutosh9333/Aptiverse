"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function RegionalPreferences() {
  const { language, patch } = useUserPreferences();
  return (
    <SettingsCard title="Regional Formats">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date format">
          <Select value={language.dateFormat} onChange={(e) => patch("language", { dateFormat: e.target.value })}>
            {["DD MMM YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].map((f) => <option key={f}>{f}</option>)}
          </Select></Field>
        <Field label="Time format">
          <Select value={language.timeFormat} onChange={(e) => patch("language", { timeFormat: e.target.value as "12h" | "24h" })}>
            <option value="12h">12-hour (2:30 PM)</option><option value="24h">24-hour (14:30)</option>
          </Select></Field>
      </div>
      <p className="mt-3 text-sm text-muted">Preview: {language.dateFormat === "YYYY-MM-DD" ? "2026-12-24" : language.dateFormat === "MM/DD/YYYY" ? "12/24/2026" : "24 Dec 2026"} · {language.timeFormat === "12h" ? "2:30 PM" : "14:30"}</p>
    </SettingsCard>
  );
}
