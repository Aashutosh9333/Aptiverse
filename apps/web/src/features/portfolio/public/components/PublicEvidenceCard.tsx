import type { PortfolioEvidence } from "../../shared/types/portfolio.types";
import { PortfolioEvidenceCard } from "../../shared/components/PortfolioEvidenceCard";
import { validatePublicEvidence } from "../utils/validatePublicEvidence";
export function PublicEvidenceCard({ evidence }: { evidence: PortfolioEvidence }) {
  // Revoked records render in their revoked state (P19-K); verified ones link to P12.
  void validatePublicEvidence(evidence);
  return <PortfolioEvidenceCard evidence={evidence} />;
}
