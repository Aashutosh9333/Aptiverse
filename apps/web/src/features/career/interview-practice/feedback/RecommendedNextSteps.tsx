"use client";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { btnPrimary, card } from "../components/interview-ui";

export function RecommendedNextSteps() {
  const { feedback, startSession, showToast, mode, recommendations } = useInterviewStore();
  const steps = feedback.nextSteps.length ? feedback.nextSteps : mode === "live" ? recommendations.map((r) => r.title) : [];
  return (
    <section className={card}>
      <h3 className="mb-3 font-display font-bold text-ink">Recommended next steps</h3>
      <ol className="list-inside list-decimal space-y-2 text-sm text-ink">
        {steps.map((s) => <li key={s}>{s}</li>)}{steps.length === 0 ? <li className="list-none text-muted">No next steps returned yet.</li> : null}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => startSession({ ...defaultConfig, type: "technical", mode: "Self-paced" })}>Start Recommended Practice</button>
        <button className="text-sm font-medium text-primary" onClick={() => showToast(mode === "live" ? "Recommendations already come from your practice history — start the recommended practice to act on them." : "Next steps added to your preparation plan (simulated).")}>Add to Preparation Plan</button>
      </div>
    </section>
  );
}
