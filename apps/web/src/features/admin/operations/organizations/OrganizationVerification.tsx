"use client";
import { Badge, Btn } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { Organization } from "../types/operations.types";

export function OrganizationVerification({ org }: { org: Organization }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const update = (status: Organization["status"], action: string, label: string) =>
    requestSensitive({
      title: `${label} ${org.name}?`,
      description: `Organization status becomes ${status}. Members are notified; the change is audited.`,
      actionLabel: label, danger: status === "Suspended", requireRecentAuth: status === "Suspended",
      onConfirm: (reason) => runAdminAction(setToast, logAudit, async () => {
        if (action === "organization.verified") await adminApi.verifyOrganization(org.id, "verified", reason);
        else if (action === "organization.suspended") await adminApi.suspendOrganization(org.id, true, reason);
        else await adminApi.suspendOrganization(org.id, false, reason);
      }, `${org.name} is now ${status} (audited).`),
    });
  return (
    <div className="space-y-3 text-sm">
      <p className="flex justify-between"><span className="text-muted">Verification</span>
        <Badge tone={org.status === "Verified" ? "success" : org.status === "Pending" ? "warning" : "error"}>{org.status}</Badge></p>
      <p className="flex justify-between"><span className="text-muted">Risk signals</span>
        <Badge tone={org.risk === "High" ? "error" : org.risk === "Medium" ? "warning" : "success"}>{org.risk}</Badge></p>
      <p className="text-muted">Verification decisions require a reason and are written to the audit log. Application data stays private to the organization.</p>
      <div className="flex flex-wrap gap-2">
        {org.status !== "Verified" ? <Btn variant="primary" onClick={() => update("Verified", "organization.verified", "Verify organization")}>Verify organization</Btn> : null}
        {org.status !== "Suspended" ? <Btn variant="danger" onClick={() => update("Suspended", "organization.suspended", "Suspend organization")}>Suspend</Btn> : null}
        {org.status === "Suspended" ? <Btn onClick={() => update("Pending", "organization.reinstated", "Reinstate organization")}>Reinstate to pending</Btn> : null}
      </div>
    </div>
  );
}
