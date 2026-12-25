"use client";
import { Btn } from "./SettingsCard";
export function SettingsFormFooter({ onCancel, onSave, saveDisabled, saveLabel = "Save Changes" }:
  { onCancel: () => void; onSave: () => void; saveDisabled?: boolean; saveLabel?: string }) {
  return (
    <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
      <Btn onClick={onCancel}>Cancel Changes</Btn>
      <Btn variant="soft" onClick={onSave} disabled={saveDisabled}>{saveLabel}</Btn>
    </div>
  );
}
