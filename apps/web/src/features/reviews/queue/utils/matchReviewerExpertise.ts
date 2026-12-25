export interface ExpertiseMatch {
  /** Percentage of the submission's tech covered by reviewer expertise. */
  score: number;
  matchedTech: string[];
  matches: boolean;
}

/** Score how well a submission's technology matches reviewer expertise. */
export function matchReviewerExpertise(expertise: string[], tech: string[]): ExpertiseMatch {
  const matchedTech = tech.filter((t) => expertise.includes(t));
  const score = tech.length === 0 ? 0 : Math.round((matchedTech.length / tech.length) * 100);
  return { score, matchedTech, matches: matchedTech.length > 0 };
}
