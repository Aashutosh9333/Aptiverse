"use client";
import { Toggle } from "../components/SettingsCard";
export function NotificationChannelControl({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <span className="flex justify-center"><Toggle label={label} checked={checked} onChange={onChange} disabled={disabled} /></span>
  );
}
