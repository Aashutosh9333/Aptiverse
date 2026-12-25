"use client";
import { PortfolioDrawerShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioEvidence } from "../hooks/usePortfolioEvidence";

// P18-N Evidence Picker drawer
export function EvidencePickerDrawer() {
  const draft = usePortfolioDraft();
  const { allEvidence, addEvidence, isSelected } = usePortfolioEvidence();
  return (
    <PortfolioDrawerShell title="Evidence Picker" onClose={() => draft.setDrawer(null)}>
      <ul className="mt-4 space-y-2 text-sm">
        {allEvidence.map((e) => (
          <li key={e.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <span>
              {e.title}
              <span className="block text-xs text-muted">
                {e.id}
                {e.revoked ? " · Revoked" : e.publiclyEligible ? " · Verified evidence" : " · Private"}
              </span>
            </span>
            <button
              disabled={isSelected(e.id)}
              onClick={() => addEvidence(e.id)}
              className="font-semibold text-primary disabled:text-muted"
            >
              {isSelected(e.id) ? "Added" : "Add"}
            </button>
          </li>
        ))}
        {allEvidence.length === 0 ? (
          <li className="text-muted">No evidence records yet.</li>
        ) : null}
      </ul>
    </PortfolioDrawerShell>
  );
}
