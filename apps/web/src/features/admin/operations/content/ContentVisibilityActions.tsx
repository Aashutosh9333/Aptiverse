"use client";
import { Btn } from "../components/ops-ui";
import { adminApi, runAdminAction, sensitiveBody } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";
import type { ContentItem } from "../types/operations.types";

export function ContentVisibilityActions({ item }: { item: ContentItem }) {
  const requestSensitive = useOperationsStore((s) => s.requestSensitive);
  const logAudit = useOperationsStore((s) => s.logAudit);
  const setToast = useOperationsStore((s) => s.setToast);
  const change = (status: ContentItem["status"], label: string) =>
    requestSensitive({
      title: `${label} “${item.title}”?`,
      description: `Content status becomes ${status}. Learner progress on published versions is preserved.`,
      actionLabel: label, danger: status === "Hidden",
      onConfirm: (reason) => runAdminAction(setToast, logAudit, async () => {
        if (status === "Hidden") {
          // Content removal is high-risk (MFA + recent auth), reversible.
          const { api } = await import("@/lib/api");
          await api("/api/v1/admin/content/removal", {
            method: "POST",
            body: JSON.stringify(sensitiveBody({
              targetType: item.targetType ?? "resource", targetId: item.id, reason,
            })),
          });
        } else if (item.enforcementId) {
          await adminApi.reverseEnforcement(item.enforcementId, { reason });
        } else {
          throw new Error("Approve/publish happens in the curriculum studio; no active removal to restore.");
        }
      }, `“${item.title}” is now ${status} (audited).`),
    });
  return (
    <span className="flex gap-1.5">
      {item.status !== "Hidden"
        ? <Btn className="!px-2.5 !py-1 text-xs" onClick={() => change("Hidden", "Hide content")}>Hide</Btn>
        : <Btn className="!px-2.5 !py-1 text-xs" onClick={() => change("Published", "Restore content")}>Restore</Btn>}
      {item.status === "In Review"
        ? <Btn variant="soft" className="!px-2.5 !py-1 text-xs" onClick={() => change("Published", "Approve & publish")}>Approve</Btn>
        : null}
    </span>
  );
}
