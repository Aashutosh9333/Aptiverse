import type { PortfolioSkillGroup as SkillGroup } from "../../shared/types/portfolio.types";
import { PortfolioSkillGroup } from "../../shared/components/PortfolioSkillGroup";
export function PublicSkillGroup({ group }: { group: SkillGroup }) {
  return <PortfolioSkillGroup group={group} />;
}
