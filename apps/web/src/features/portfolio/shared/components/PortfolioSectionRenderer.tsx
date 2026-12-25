import type { ReactNode } from "react";
import type { PortfolioSectionKey } from "../types/portfolio.types";

const IDS: Partial<Record<PortfolioSectionKey, string>> = {
  projects: "projects", evidence: "evidence", experience: "experience",
};
export function PortfolioSectionRenderer({ sectionKey, title, action, children }: {
  sectionKey: PortfolioSectionKey; title: ReactNode; action?: ReactNode; children: ReactNode;
}) {
  return (
    <section id={IDS[sectionKey]}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
