"use client";
import { Select } from "../components/SettingsCard";
import type { Visibility } from "../types/preferences.types";
export function FieldVisibilityControl({ label, desc, value, onChange, members = false }:
  { label: string; desc?: string; value: Visibility; onChange: (v: Visibility) => void; members?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div><p className="text-sm font-medium text-ink">{label}</p>
      {desc ? <p className="text-sm text-muted">{desc}</p> : null}</div>
      <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Visibility)} className="w-auto">
        <option value="public">Public</option>
        {members
          ? <option value="members">Members only</option>
          : <option value="unlisted">Unlisted (link only)</option>}
        <option value="private">Private</option>
      </Select>
    </div>
  );
}
