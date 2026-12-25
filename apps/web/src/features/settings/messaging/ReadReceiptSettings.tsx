"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
export function ReadReceiptSettings() {
  const { messaging, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Receipts & Typing">
      <div className="divide-y divide-border">
        <SettingsToggleRow label="Read receipts" desc="Let senders see when you read their message."
          checked={messaging.readReceipts} onChange={(v) => patch("messaging", { readReceipts: v })} />
        <SettingsToggleRow label="Typing indicators" checked={messaging.typingIndicators}
          onChange={(v) => patch("messaging", { typingIndicators: v })} />
      </div>
    </SettingsCard>
  );
}
