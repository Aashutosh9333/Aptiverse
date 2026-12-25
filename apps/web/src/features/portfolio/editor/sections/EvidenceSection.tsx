"use client";
import { PortfolioEvidenceCard } from "../components/PortfolioEvidenceCard";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioEvidence } from "../hooks/usePortfolioEvidence";

// P18-F Engineering Evidence
export function EvidenceSection() {
  const draft = usePortfolioDraft();
  const { allEvidence, isSelected, toggleEvidence } = usePortfolioEvidence();
  return (
    <div>
      <ul className="space-y-2">
        {allEvidence.map((e) => (
          <PortfolioEvidenceCard key={e.id} evidence={e} variant="editor" selected={isSelected(e.id)} onToggle={toggleEvidence} />
        ))}
        {allEvidence.length === 0 ? (
          <li className="text-sm text-muted">No evidence records yet. Accepted reviewed work creates evidence automatically.</li>
        ) : null}
      </ul>
      <button onClick={() => draft.setDrawer("evidence")} className="mt-3 text-sm font-semibold text-primary">
        Evidence Picker
      </button>
    </div>
  );
}
