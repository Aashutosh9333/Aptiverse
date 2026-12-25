"use client";
import { SettingsCard } from "../components/SettingsCard";
import { useConnectedAccounts } from "../hooks/useConnectedAccounts";
export function PendingInvitations() {
  const { invitations } = useConnectedAccounts();
  return (
    <SettingsCard title="Pending Invitations">
      {invitations.length === 0 ? <p className="text-sm text-muted">No pending invitations.</p> : (
        <ul className="divide-y divide-border">
          {invitations.map((inv) => (
            <li key={inv.id} className="py-3">
              <p className="text-sm font-semibold text-ink">{inv.workspace}</p>
              <p className="text-sm text-muted">Invited by {inv.invitedBy} as {inv.role} · expires {inv.expires}</p>
              <p className="mt-1 text-xs text-muted">Use the secure invitation link sent to your email to accept or decline.</p>
            </li>
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
