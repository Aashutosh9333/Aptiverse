"use client";
import { useState } from "react";
import { Avatar, Badge, Btn, DrawerShell, statusTone } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminUser } from "../types/operations.types";
import { AccountRestrictionDialog } from "./AccountRestrictionDialog";
import { UserRoleManager } from "./UserRoleManager";
import { UserSecurityPanel } from "./UserSecurityPanel";

/** State P30-D: user details drawer. */
export function UserDetailsDrawer({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const [restrictOpen, setRestrictOpen] = useState(false);
  const users = useOperationsStore((s) => s.users);
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const live = users.find((u) => u.id === user.id) ?? user;
  return (
    <DrawerShell title={live.name} desc={`${live.id} · ${live.email}`} onClose={onClose}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Avatar name={live.name} size={52} />
          <div>
            <Badge tone={statusTone(live.status)}>{live.status}</Badge>
            <p className="mt-1 text-sm text-muted">Registered {live.registered} · Last active {live.lastActive}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[["Submissions", live.submissions], ["Evidence", live.evidence], ["Reports", live.reports]].map(([l, v]) => (
            <div key={l as string} className="rounded-xl bg-surface-subtle px-2 py-3">
              <p className="font-display text-lg font-bold text-ink">{v}</p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
        {live.restrictionReason ? (
          <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">Restriction: {live.restrictionReason}</p>
        ) : null}
        <section>
          <h4 className="mb-2 font-display font-bold text-ink">Platform role</h4>
          <UserRoleManager user={live} />
        </section>
        <section>
          <h4 className="mb-2 font-display font-bold text-ink">Security</h4>
          <UserSecurityPanel user={live} />
        </section>
        <section className="border-t border-border pt-4">
          {live.status === "Active" ? (
            <Btn variant="danger" onClick={() => setRestrictOpen(true)}>Restrict account…</Btn>
          ) : (
            <Btn variant="primary" onClick={() => requestSensitive({
              title: `Lift restriction for ${live.name}?`,
              description: "The account returns to Active immediately.",
              actionLabel: "Lift restriction",
              onConfirm: (reason) => runAdminAction(setToast, logAudit, async () => {
                const detail = await adminApi.user(live.id) as { item: { enforcement?: Array<{ id: string; status: string }> } };
                const active = (detail.item.enforcement ?? []).filter((e) => e.status === "active");
                if (!active.length) throw new Error("No active enforcement found to reverse.");
                for (const e of active) await adminApi.reverseEnforcement(e.id, { reason });
              }, `Restriction lifted for ${live.name} (audited).`),
            })}>Lift restriction</Btn>
          )}
        </section>
      </div>
      {restrictOpen ? <AccountRestrictionDialog user={live} onClose={() => setRestrictOpen(false)} /> : null}
    </DrawerShell>
  );
}
