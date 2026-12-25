import type { PortfolioData, PortfolioSectionKey } from "../../shared/types/portfolio.types";
import { PORTFOLIO_SECTION_ORDER } from "../../shared/components/PortfolioRenderer";

/** Hide empty optional sections so every published portfolio stays professional. */
export function resolvePublicSections(data: PortfolioData): PortfolioSectionKey[] {
  const has: Record<PortfolioSectionKey, boolean> = {
    about: Boolean(data.about),
    projects: data.projects.length > 0,
    evidence: data.evidence.length > 0,
    contributions: data.contributions.length > 0,
    experience: data.experience.length > 0,
    education: data.education.length > 0,
    certifications: data.certifications.length > 0,
  };
  return PORTFOLIO_SECTION_ORDER.filter((k) => has[k]);
}
