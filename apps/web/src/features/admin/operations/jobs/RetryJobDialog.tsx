"use client";
import { Btn, DialogShell } from "../components/ops-ui";
import { adminApi, runAdminAction } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { BackgroundJob } from "../types/operations.types";

export function RetryJobDialog({ job, onClose }: { job: BackgroundJob; onClose: () => void }) {
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  return (
    <DialogShell title={`Retry ${job.name}?`} desc={`${job.id} · queue ${job.queue} · attempt ${job.attempts + 1}. Jobs must be idempotent before retrying.`} onClose={onClose}>
      {job.error ? <p className="mb-4 rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">Last error: {job.error}</p> : null}
      <div className="flex justify-end gap-2">
        <Btn onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={async () => {
          const ok = await runAdminAction(setToast, logAudit,
            () => adminApi.retryJob(job.id),
            `${job.name} retried (allowlisted job, audited).`);
          if (ok) onClose();
        }}>Retry job</Btn>
      </div>
    </DialogShell>
  );
}
