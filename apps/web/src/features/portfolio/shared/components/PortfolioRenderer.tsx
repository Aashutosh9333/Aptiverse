import type { ReactNode } from "react";
import type { PortfolioSectionKey, PortfolioTemplateName } from "../types/portfolio.types";
import { ProfessionalTemplate } from "../templates/ProfessionalTemplate";
import { MinimalTemplate } from "../templates/MinimalTemplate";
import { TechnicalTemplate } from "../templates/TechnicalTemplate";

/**
 * Shared P18/P19 renderer: selects the template shell and renders the
 * visible sections in canonical order. Section content is supplied by the
 * host page (P19 public sections / P18 editor preview) so preview and
 * published portfolio stay consistent.
 */
export const PORTFOLIO_SECTION_ORDER: PortfolioSectionKey[] = [
  "about", "projects", "evidence", "contributions", "experience", "education", "certifications",
];
export function PortfolioRenderer({ template = "Professional", sections, visibleSections }: {
  template?: PortfolioTemplateName;
  sections: Partial<Record<PortfolioSectionKey, ReactNode>>;
  visibleSections?: PortfolioSectionKey[];
}) {
  const order = PORTFOLIO_SECTION_ORDER.filter(
    (k) => sections[k] && (!visibleSections || visibleSections.includes(k)),
  );
  const body = <div className="space-y-5">{order.map((k) => <div key={k}>{sections[k]}</div>)}</div>;
  if (template === "Minimal") return <MinimalTemplate>{body}</MinimalTemplate>;
  if (template === "Technical") return <TechnicalTemplate>{body}</TechnicalTemplate>;
  return <ProfessionalTemplate>{body}</ProfessionalTemplate>;
}
