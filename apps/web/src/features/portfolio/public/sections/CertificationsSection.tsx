import type { PortfolioCertification } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";

export function CertificationsSection({ certifications }: { certifications: PortfolioCertification[] }) {
  if (!certifications.length) return null;
  return (
    <PortfolioSectionRenderer sectionKey="certifications" title="Certifications">
      <div className="space-y-3">
        {certifications.map((c) => (
          <article key={c.title} className="flex flex-wrap justify-between gap-2 rounded-2xl border border-border bg-surface p-5">
            <div><h3 className="font-semibold">{c.title}</h3><p className="text-sm text-muted">{c.issuer}</p></div>
            <span className="text-xs text-muted">{c.when}</span>
          </article>
        ))}
      </div>
    </PortfolioSectionRenderer>
  );
}
