import type { PortfolioEvidence } from "../../shared/types/portfolio.types";
/**
 * Public evidence is filtered server-side (revoked/private never reaches
 * the client); this is a defensive client check only.
 */
export function validatePublicEvidence(evidence: PortfolioEvidence): boolean {
  return !evidence.revoked && evidence.id.length > 0;
}
export function countVerifiedEvidence(evidence: PortfolioEvidence[]): number {
  return evidence.filter(validatePublicEvidence).length;
}
