"use client";
import { Field, SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function AccessibilityPreferences() {
  const { accessibility, patch } = useUserPreferences();
  return (
    <SettingsCard title="Accessibility">
      <Field label={`Interface text size — ${accessibility.fontScale}%`}>
        <input type="range" min={80} max={150} step={5} value={accessibility.fontScale} className="w-full accent-primary"
          onChange={(e) => patch("accessibility", { fontScale: Number(e.target.value) })} />
      </Field>
      <div className="mt-2 divide-y divide-border">
        <SettingsToggleRow label="High contrast" desc="Stronger text and border contrast."
          checked={accessibility.highContrast} onChange={(v) => patch("accessibility", { highContrast: v })} />
        <SettingsToggleRow label="Highlight keyboard focus" desc="Always show a visible focus ring."
          checked={accessibility.focusHighlight} onChange={(v) => patch("accessibility", { focusHighlight: v })} />
        <SettingsToggleRow label="Screen-reader hints" desc="Extra descriptive labels for complex controls."
          checked={accessibility.screenReaderHints} onChange={(v) => patch("accessibility", { screenReaderHints: v })} />
      </div>
    </SettingsCard>
  );
}
