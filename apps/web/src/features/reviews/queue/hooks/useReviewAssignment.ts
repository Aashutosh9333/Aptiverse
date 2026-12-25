"use client";
import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { reviewAssignmentApi } from "../services/reviewAssignment.api";
import type { ReviewDialogKind, ReviewRow, ReviewerWorkload } from "../types/reviewQueue.types";
import { checkReviewerEligibility } from "../utils/checkReviewerEligibility";

interface AssignmentDeps {
  workload: ReviewerWorkload;
  currentUserId: string | null;
  onMessage: (message: string) => void;
  onClosePreview: () => void;
}

/** Assignment dialogs backed by real mutations; queue/summary/analytics
 * invalidate on success, server errors surface verbatim. */
export function useReviewAssignment({ workload, currentUserId, onMessage, onClosePreview }: AssignmentDeps) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<ReviewDialogKind | null>(null);
  const [dialogRow, setDialogRow] = useState<ReviewRow | null>(null);

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    void queryClient.invalidateQueries({ queryKey: ["review-queue-summary"] });
    void queryClient.invalidateQueries({ queryKey: ["review-analytics"] });
    void queryClient.invalidateQueries({ queryKey: ["review-activity"] });
  }, [queryClient]);

  const finish = useCallback(
    (message: string) => {
      onMessage(message);
      setDialog(null);
      onClosePreview();
      invalidate();
    },
    [onMessage, onClosePreview, invalidate],
  );
  const fail = useCallback(
    (err: unknown) => {
      onMessage(
        err instanceof ApiError
          ? `${err.message} (${err.code})`
          : "Assignment failed. Refresh and retry.",
      );
      setDialog(null);
      invalidate();
    },
    [onMessage, invalidate],
  );

  const claimMutation = useMutation({
    mutationFn: (row: ReviewRow) => reviewAssignmentApi.claim(row.reviewRequestId),
    onSuccess: (_d, row) => finish(`Claimed ${row.id}. Continue Review opens P11.`),
    onError: fail,
  });
  const releaseMutation = useMutation({
    mutationFn: (row: ReviewRow) => reviewAssignmentApi.release(row.reviewRequestId),
    onSuccess: (_d, row) => finish(`Released ${row.id} back to the queue.`),
    onError: fail,
  });
  const reassignMutation = useMutation({
    mutationFn: ({ row, reason }: { row: ReviewRow; reason: string }) =>
      reviewAssignmentApi.requestReassignment(row.reviewRequestId, reason),
    onSuccess: () => finish("Reassignment requested — the review returned to the unassigned queue."),
    onError: fail,
  });
  const conflictMutation = useMutation({
    mutationFn: ({ row, reason }: { row: ReviewRow; reason: string }) =>
      reviewAssignmentApi.reportConflict(row.reviewRequestId, reason),
    onSuccess: () => finish("Conflict reported — the review returned to the unassigned queue."),
    onError: fail,
  });

  const open = useCallback((kind: ReviewDialogKind, row: ReviewRow | null = null) => {
    setDialogRow(row);
    setDialog(kind);
  }, []);
  const close = useCallback(() => setDialog(null), []);
  const eligibilityFor = useCallback(
    (row: ReviewRow) => checkReviewerEligibility(row, workload, currentUserId),
    [workload, currentUserId],
  );

  return {
    dialog, dialogRow, open, close, eligibilityFor,
    confirmClaim: () => { if (dialogRow) claimMutation.mutate(dialogRow); },
    confirmRelease: () => { if (dialogRow) releaseMutation.mutate(dialogRow); },
    submitReassignment: (reason: string) => {
      if (dialogRow) reassignMutation.mutate({ row: dialogRow, reason });
    },
    submitConflict: (reason: string) => {
      if (dialogRow) conflictMutation.mutate({ row: dialogRow, reason });
    },
    dismissGuidelines: () => { onMessage(""); setDialog(null); onClosePreview(); },
    busy:
      claimMutation.isPending || releaseMutation.isPending ||
      reassignMutation.isPending || conflictMutation.isPending,
  };
}
