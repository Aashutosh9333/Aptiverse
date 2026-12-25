import type { PortfolioExperience } from "../../shared/types/portfolio.types";
import { PortfolioSectionRenderer } from "../../shared/components/PortfolioSectionRenderer";
import { ExperienceTimeline } from "../components/ExperienceTimeline";

export function ExperienceSection({ experience }: { experience: PortfolioExperience[] }) {
  return (
    <PortfolioSectionRenderer sectionKey="experience" title="Work Experience"
      action={<span className="text-xs text-muted">Self-reported</span>}>
      <ExperienceTimeline experience={experience} />
    </PortfolioSectionRenderer>
  );
}
