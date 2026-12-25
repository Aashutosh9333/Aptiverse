"use client";
import { Badge, DrawerShell, statusTone } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Organization } from "../types/operations.types";
import { OrganizationVerification } from "./OrganizationVerification";

/** State P30-F: organization details drawer. */
export function OrganizationDetailsDrawer({ org, onClose }: { org: Organization; onClose: () => void }) {
  const organizations = useOperationsStore((s) => s.organizations);
  const live = organizations.find((o) => o.id === org.id) ?? org;
  return (
    <DrawerShell title={live.name} desc={`${live.id} · ${live.type} organization`} onClose={onClose}>
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          {[["Members", live.members], ["Jobs", live.jobs], ["Risk", live.risk]].map(([l, v]) => (
            <div key={l as string} className="rounded-xl bg-surface-subtle px-2 py-3">
              <p className="font-display text-lg font-bold text-ink">{v}</p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2 text-sm">
          <p className="flex justify-between"><span className="text-muted">Owner</span><strong className="text-ink">{live.owner}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Created</span><strong className="text-ink">{live.created}</strong></p>
          <p className="flex justify-between"><span className="text-muted">Status</span><Badge tone={statusTone(live.status)}>{live.status}</Badge></p>
        </div>
        <section>
          <h4 className="mb-2 font-display font-bold text-ink">Verification & enforcement</h4>
          <OrganizationVerification org={live} />
        </section>
      </div>
    </DrawerShell>
  );
}
