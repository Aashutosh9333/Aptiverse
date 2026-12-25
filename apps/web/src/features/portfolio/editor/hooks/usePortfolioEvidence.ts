"use client";
import { useQuery } from "@tanstack/react-query";
import { portfolioApi } from "../services/portfolio.api";
import { usePortfolioDraft } from "./usePortfolioDraft";

// Selected evidence from the server aggregate + available own evidence.
// Revoked/private records are labelled and never publicly eligible.
export function usePortfolioEvidence() {
  const draft = usePortfolioDraft();
  const available = useQuery({
    queryKey: ["me-portfolio-evidence-available"],
    queryFn: portfolioApi.evidenceAvailable,
    enabled: Boolean(draft.data),
  });
  const selected = draft.data?.evidence ?? [];
  const selectedIds = new Set(selected.map((e) => e.evidenceId));
  const allEvidence = [
    ...selected.map((e) => ({
      id: e.evidenceId, selectionId: e.id, title: e.title,
      publiclyEligible: e.publiclyEligible, revoked: e.revoked,
    })),
    ...(available.data?.items ?? [])
      .filter((e) => !selectedIds.has(e.evidenceId))
      .map((e) => ({
        id: e.evidenceId, selectionId: null as string | null,
        title: e.title, publiclyEligible: e.publiclyEligible,
        revoked: e.revoked,
      })),
  ];
  const toggleEvidence = (evidenceId: string) => {
    const sel = selected.find((e) => e.evidenceId === evidenceId);
    if (sel) {
      void draft.run(
        () => portfolioApi.removeEvidence(sel.id),
        `Removed evidence ${evidenceId} from portfolio (record kept).`,
      );
    } else {
      void draft.run(
        () => portfolioApi.addEvidence(evidenceId),
        `Added evidence ${evidenceId}.`,
      );
    }
  };
  return {
    allEvidence,
    selectedEvidence: selected.map((e) => e.evidenceId),
    selectedRecords: selected,
    isSelected: (id: string) => selectedIds.has(id),
    toggleEvidence,
    addEvidence: (id: string) => {
      if (!selectedIds.has(id)) toggleEvidence(id);
    },
  };
}
