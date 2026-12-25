"use client";
import { Field, Select, SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
export function DirectMessagePermissions() {
  const { messaging, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Who Can Message You" desc="Shared with the P26 Inbox — one communication system.">
      <Field label="Direct messages from">
        <Select value={messaging.whoCanMessage} onChange={(e) => patch("messaging", { whoCanMessage: e.target.value as "everyone" | "connections" | "nobody" })}>
          <option value="everyone">Everyone</option>
          <option value="connections">Connections &amp; hiring teams I applied to</option>
          <option value="nobody">Nobody</option>
        </Select></Field>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Recruiter messages from">
          <Select value={messaging.recruiterMessages} onChange={(e) => patch("messaging", { recruiterMessages: e.target.value as "everyone" | "connections" | "nobody" })}>
            <option value="everyone">Everyone</option>
            <option value="connections">Connections &amp; hiring teams I applied to</option>
            <option value="nobody">Nobody</option>
          </Select></Field>
        <Field label="Group invitations from">
          <Select value={messaging.groupInvitations} onChange={(e) => patch("messaging", { groupInvitations: e.target.value as "everyone" | "connections" | "nobody" })}>
            <option value="everyone">Everyone</option><option value="connections">Connections</option><option value="nobody">Nobody</option>
          </Select></Field>
      </div>
      <div className="mt-2 divide-y divide-border">
        <SettingsToggleRow label="Message requests" desc="Others can send a request you approve first."
          checked={messaging.messageRequests} onChange={(v) => patch("messaging", { messageRequests: v })} />
        <SettingsToggleRow label="Message notifications" desc="Notify me about new messages."
          checked={messaging.messageNotifications} onChange={(v) => patch("messaging", { messageNotifications: v })} />
      </div>
    </SettingsCard>
  );
}
