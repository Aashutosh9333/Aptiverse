"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { Btn, DialogShell, Field, Select, Textarea } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

/** Exports are high-risk: MFA + dual-control approval + private expiring file. */
export function ExportReportDialog() {
  const open = useOperationsStore((s) => s.exportOpen);
  const setOpen = useOperationsStore((s) => s.setExportOpen);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const [kind, setKind] = useState("analytics");
  const [reason, setReason] = useState("");
  if (!open) return null;
  return (
    <DialogShell title="Request Export"
      desc="Exports need MFA and a second admin's approval. The file is private, bounded and expires."
      onClose={() => setOpen(false)}>
      <div className="space-y-4">
        <Field label="Export kind">
          <Select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="analytics">Analytics summary</option>
            <option value="audit">Audit log</option>
            <option value="organization">Organizations</option>
            <option value="user">Users</option>
            <option value="case">Moderation cases</option>
          </Select>
        </Field>
        <Field label="Reason (audited)">
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this export necessary?" />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Btn onClick={() => setOpen(false)}>Cancel</Btn>
          <Btn variant="primary" disabled={reason.trim().length < 10} onClick={async () => {
            const ok = await runAdminAction(setToast, logAudit, () =>
              adminApi.requestExport(sensitiveBody({ kind, reason: reason.trim() })),
              "Export requested. A second admin must approve before generation.");
            if (ok) { setOpen(false); setReason(""); }
          }}><Download size={15} /> Request export</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
