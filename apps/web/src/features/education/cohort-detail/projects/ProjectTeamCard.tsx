import {Card,Avatar,ProgressBar} from "../components/cohort-ui";
import {TeamContributionSummary} from "./TeamContributionSummary";
import type {Team} from "../types/cohort.types";
export function ProjectTeamCard({team}:{team:Team}){
  return <Card><p className="font-display font-bold text-ink">{team.name}</p><p className="text-sm text-muted">{team.project}</p>
  <div className="mt-3 flex -space-x-2">{team.members.map(m=>(<Avatar key={m} name={m} size="sm"/>))}</div>
  <p className="mt-2 text-xs text-muted">{team.members.join(", ")}</p>
  <div className="mt-3"><ProgressBar value={team.progress}/></div><TeamContributionSummary team={team}/></Card>;
}
