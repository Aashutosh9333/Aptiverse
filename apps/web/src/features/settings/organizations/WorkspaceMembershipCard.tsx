"use client";
import { Badge, Btn } from "../components/SettingsCard";
import { useSettingsStore } from "../store/settings-ui.store";
import type { WorkspaceMembership } from "../types/integration.types";
export function WorkspaceMembershipCard({ membership }: { membership: WorkspaceMembership }) {
  const openDialog = useSettingsStore((s) => s.openDialog);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">{membership.name}
          {membership.personal ? <Badge tone="pill">Personal</Badge> : null}</p>
        <p className="text-sm text-muted">{membership.role} · {membership.members} member(s)</p>
      </div>
      {!membership.personal ? <Btn onClick={() => openDialog("leaveWorkspace", membership.id)}>Leave</Btn> : null}
    </li>
  );
}
