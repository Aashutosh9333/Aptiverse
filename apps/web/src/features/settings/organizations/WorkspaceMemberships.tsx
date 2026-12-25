"use client";
import { SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
import { PendingInvitations } from "./PendingInvitations";
import { WorkspaceMembershipCard } from "./WorkspaceMembershipCard";
export function WorkspaceMemberships() {
  const { memberships } = useConnectedAccounts();
  return (
    <SettingsSection title="Organizations & Workspaces" desc="Personal and organization settings stay separate; organization permissions are managed by each workspace.">
      <SettingsCard title="Your Memberships"><ul className="divide-y divide-border">
        {memberships.map((m) => <WorkspaceMembershipCard key={m.id} membership={m} />)}
      </ul></SettingsCard>
      <PendingInvitations />
    </SettingsSection>
  );
}
