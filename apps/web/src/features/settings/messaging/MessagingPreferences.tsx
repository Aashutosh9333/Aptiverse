"use client";
import { SettingsSection } from "../components/SettingsSection";
import { DirectMessagePermissions } from "./DirectMessagePermissions";
import { PresencePreferences } from "./PresencePreferences";
import { ReadReceiptSettings } from "./ReadReceiptSettings";
export function MessagingPreferences() {
  return (
    <SettingsSection title="Messaging Preferences" desc="Controls shared with your Inbox.">
      <DirectMessagePermissions />
      <ReadReceiptSettings />
      <PresencePreferences />
    </SettingsSection>
  );
}
