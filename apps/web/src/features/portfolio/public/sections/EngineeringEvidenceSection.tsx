import { ShieldCheck } from "lucide-react";
import type { PortfolioEvidence } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";
import { PublicEvidenceCard } from "../components/PublicEvidenceCard";

export function EngineeringEvidenceSection({ evidence }: { evidence: PortfolioEvidence[] }) {
  return (
    <PortfolioSectionRenderer sectionKey="evidence"
      title={<span className="flex items-center gap-2"><ShieldCheck size={19} className="text-success" /> Engineering Evidence</span>}>
      <p className="-mt-2 rounded-xl bg-surface-subtle p-3 text-sm text-muted">
        Review-backed evidence connects a specific engineering achievement with its reviewed implementation and recorded review outcome.
      </p>
      <div className="mt-3 space-y-3">
        {evidence.map((e) => <PublicEvidenceCard key={e.id} evidence={e} />)}
      </div>
    </PortfolioSectionRenderer>
  );
}
