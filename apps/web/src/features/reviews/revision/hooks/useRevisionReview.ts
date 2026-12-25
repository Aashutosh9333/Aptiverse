"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, authApi } from "@/lib/api";
import { revisionApi } from "../services/revision.api";
import type { DecisionState, ReviewDecision } from "../types/revision.types";
import {
  canAcceptContribution,
  countEvaluatedCriteria,
  countPassedCriteria,
} from "../utils/reviewProgress";

/**
 * P11 reviewer-workspace state backed by the B03 unified review engine:
 * detail/rubric/draft/feedback/history from the API, mutations invalidate
 * queue + detail + submission/evidence views. Drafts persist server-side
 * with optimistic-concurrency versions; finalized reviews are immutable.
 */
export function useRevisionReview(revisionId: string) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<string>("Overview");
  const [feedbackText, setFeedbackText] = useState("");
  const [draftFeedbackText, setDraftFeedbackText] = useState("");
  const [decisionMsg, setDecisionMsg] = useState("");
  const [decision, setDecision] = useState<DecisionState>(null);
  const [draftSaved, setDraftSaved] = useState(true);

  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false, staleTime: 60_000 });
  const detail = useQuery({
    queryKey: ["review-detail", revisionId],
    queryFn: () => revisionApi.detail(revisionId),
    enabled: Boolean(me.data?.user),
    retry: false,
  });
  const item = detail.data?.item ?? null;

  useEffect(() => {
    if (item?.review?.summary) setFeedbackText(item.review.summary);
    // Only seed the editor once per review draft.
  }, [item?.review?.id]);

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["review-detail", revisionId] });
    void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    void queryClient.invalidateQueries({ queryKey: ["review-queue-summary"] });
    void queryClient.invalidateQueries({ queryKey: ["review-analytics"] });
    void queryClient.invalidateQueries({ queryKey: ["review-activity"] });
  }, [queryClient, revisionId]);

  const fail = useCallback((err: unknown) => {
    setDecisionMsg(
      err instanceof ApiError
        ? `${err.message} (${err.code})`
        : "Request failed. Refresh and retry.",
    );
    setDraftSaved(true);
    invalidate();
  }, [invalidate]);

  const claimMutation = useMutation({
    mutationFn: () => revisionApi.claim(item!.reviewRequestId),
    onSuccess: () => { setDecisionMsg("Review claimed. Your draft is private until you decide."); invalidate(); },
    onError: fail,
  });
  const startMutation = useMutation({
    mutationFn: () => revisionApi.start(item!.assignment!.id),
    onSuccess: invalidate,
    onError: fail,
  });
  const draftMutation = useMutation({
    mutationFn: () =>
      revisionApi.saveDraft(item!.reviewRequestId, feedbackText, item!.review?.version),
    onSuccess: () => { setDraftSaved(true); setDecisionMsg("Draft saved."); invalidate(); },
    onError: fail,
  });
  const criterionMutation = useMutation({
    mutationFn: ({ criterionId, score, feedback }: { criterionId: string; score: number; feedback?: string }) =>
      revisionApi.putCriterion(
        item!.reviewRequestId,
        criterionId,
        score,
        feedback,
        item!.review?.version,
      ),
    onSuccess: invalidate,
    onError: fail,
  });
  const feedbackMutation = useMutation({
    mutationFn: () => revisionApi.postFeedback(item!.reviewRequestId, draftFeedbackText),
    onSuccess: () => {
      setDraftFeedbackText("");
      setDecisionMsg("Draft feedback saved (private until decision).");
      invalidate();
    },
    onError: fail,
  });
  const resolveMutation = useMutation({
    mutationFn: ({ id, resolved }: { id: string; resolved: boolean }) =>
      revisionApi.resolveFeedback(id, resolved),
    onSuccess: invalidate,
    onError: fail,
  });
  const decideMutation = useMutation({
    mutationFn: (d: ReviewDecision) =>
      revisionApi.decide(item!.reviewRequestId, d, feedbackText, item!.review?.version),
    onSuccess: (result, d) => {
      setDecision(d);
      setDecisionMsg(
        d === "accepted"
          ? `Accepted. Evidence ${result.evidenceId} generated — open /evidence/${(result.evidenceId ?? "").toLowerCase()}`
          : `Decision saved: ${d}. Contributor timeline updated.`,
      );
      invalidate();
    },
    onError: fail,
  });

  const criteria = useMemo(() => item?.rubric.criteria ?? [], [item]);
  const passed = countPassedCriteria(criteria);
  const evaluated = countEvaluatedCriteria(criteria);
  const requiredTotal = criteria.filter((c) => c.required).length;
  const previousFeedback = useMemo(
    () =>
      (item?.feedback ?? []).filter(
        (f) => f.visibility === "published" && (f.revisionN ?? 0) < (item?.revisionN ?? 1),
      ),
    [item],
  );
  const blockingOpen = previousFeedback.filter((f) => !f.resolved).length;
  const canAccept =
    Boolean(item?.eligibility.canDecide) &&
    canAcceptContribution(criteria, 0);

  return {
    me: me.data?.user ?? null,
    meLoading: me.isLoading,
    signedIn: Boolean(me.data?.user),
    item,
    isLoading: detail.isLoading,
    error: detail.error,
    refetch: detail.refetch,
    tab, setTab,
    criteria, passed, evaluated, requiredTotal,
    previousFeedback, blockingOpen, canAccept,
    feedbackText,
    setFeedbackText: (t: string) => { setFeedbackText(t); setDraftSaved(false); },
    draftFeedbackText, setDraftFeedbackText,
    decisionMsg, decision, draftSaved,
    busy:
      claimMutation.isPending || startMutation.isPending ||
      draftMutation.isPending || criterionMutation.isPending ||
      decideMutation.isPending,
    claim: () => claimMutation.mutate(),
    start: () => startMutation.mutate(),
    saveDraft: () => { setDraftSaved(false); draftMutation.mutate(); },
    toggleCriterion: (criterionId: string, currentlyPassed: boolean, feedback?: string) =>
      criterionMutation.mutate({ criterionId, score: currentlyPassed ? 0 : 1, feedback }),
    setCriterionFeedback: (criterionId: string, score: number, feedback: string) =>
      criterionMutation.mutate({ criterionId, score, feedback }),
    addDraftFeedback: () => feedbackMutation.mutate(),
    resolveFeedback: (id: string, resolved: boolean) =>
      resolveMutation.mutate({ id, resolved }),
    decide: (d: ReviewDecision) => decideMutation.mutate(d),
    toggleSubmit: () => setDecision(decision ? null : "submit"),
  };
}
