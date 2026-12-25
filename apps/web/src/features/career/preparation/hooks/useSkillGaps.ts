"use client";
import { usePrep } from "../store/preparation-ui.store";
import { documentedCount } from "../utils/career.utils";
/** Skill gaps hydrated from GET /career/goals/:id/skill-gaps when signed
 *  in; demo seed for guests. */
export function useSkillGaps() {
  const skills = usePrep((s) => s.skills);
  const mode = usePrep((s) => s.mode);
  return { skills, documented: documentedCount(skills), mode };
}
