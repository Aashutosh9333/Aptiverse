import type {Assessment} from "../types/cohort.types";
export function AssessmentAttempts({assessment}:{assessment:Assessment}){
  return <p className="text-sm text-muted">{assessment.attempts} of 64 students attempted · {assessment.questions} questions · max score {assessment.maxScore}{assessment.average?` · cohort average ${assessment.average}%`:""}. Individual attempts stay private to staff and the student.</p>;
}
