import type { PortfolioEducation } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";
import { EducationTimeline } from "../components/EducationTimeline";

export function EducationSection({ education }: { education: PortfolioEducation[] }) {
  return (
    <PortfolioSectionRenderer sectionKey="education" title="Education">
      <EducationTimeline education={education} />
    </PortfolioSectionRenderer>
  );
}
