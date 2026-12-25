"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";
import { CriterionRating } from "./CriterionRating";

export function EvaluationRubric() {
  const { feedback, mode } = useInterviewStore();
  return (
    <section className={`${card} space-y-4`}>
      <h3 className="font-display font-bold text-ink">Evaluation rubric</h3>
      {feedback.criteria.length
        ? feedback.criteria.map((c) => <CriterionRating key={c.name} criterion={c} />)
        : <p className="text-sm text-muted">No criterion scores yet — evaluation is {feedback.evaluationStatus?.toLowerCase() ?? "pending"}.</p>}
      <p className="text-xs text-muted">
        {mode === "live"
          ? `Criterion weights and contributions come from the server evaluation. Rating source: ${feedback.source}.`
          : `Five equally weighted evaluation criteria. Rating source: ${feedback.source}.`}
      </p>
    </section>
  );
}
