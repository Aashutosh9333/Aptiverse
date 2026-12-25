import type {Team} from "../types/cohort.types";
export function TeamContributionSummary({team}:{team:Team}){
  return <p className="mt-2 text-xs text-muted">Milestone: {team.milestone} · Mentor: {team.mentor} · Contributions tracked per member in project workspace.</p>;
}
