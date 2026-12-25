"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Btn, DialogShell, Field, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AuditEntry } from "../types/audit.types";

/** Audit export is high-risk: MFA + dual-control approval, private file. */
export function AuditExportDialog({ entries, onClose }: { entries: AuditEntry[]; onClose: () => void }) {
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [reason, setReason] = useState("");
  return (
    <DialogShell title="Request Audit Export"
      desc={`${entries.length} entries in the current view. The export itself needs MFA and a second admin's approval.`}
      onClose={onClose}>
      <div className="space-y-4">
        <Field label="Reason (audited)">
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this export necessary?" />
        </Field>
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" disabled={reason.trim().length < 10} onClick={async () => {
            const ok = await runAdminAction(setToast, logAudit, () =>
              adminApi.requestExport(sensitiveBody({ kind: "audit", reason: reason.trim() })),
              "Audit export requested. A second admin must approve.");
            if (ok) onClose();
          }}><Download size={15} /> Request export</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
