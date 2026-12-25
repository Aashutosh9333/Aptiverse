"use client";
import { Btn } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumPublishing } from "../hooks/useCurriculumPublishing";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { CurriculumQualityChecks } from "./CurriculumQualityChecks";
export function PublishingReadiness() {
  const { readiness } = useCurriculumPublishing();
  const { selected } = useLearningPaths();
  const s = useCurriculumStore();
  return (
    <section className="mt-5 rounded-2xl bg-pill/50 p-4" aria-label="Publishing readiness">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-ink">Publishing Readiness</h3>
        <span className="text-xs font-semibold text-primary-strong">{readiness.passed} of {readiness.total} checks passed</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-primary-filled" style={{ width: `${readiness.percent}%` }} />
      </div>
      <div className="mt-3"><CurriculumQualityChecks /></div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => s.set({ panelTab: "quality" })} className="text-sm font-semibold text-primary-strong hover:underline">View Quality Checks</button>
        <span className="flex-1" />
        <Btn onClick={() => s.notify(`Draft revision ${selected?.draftVersion ?? selected?.version} saved.`)}>Save Draft</Btn>
        {readiness.canPublish
          ? <Btn variant="primary" onClick={() => s.set({ dialog: "publish" })}>Publish</Btn>
          : <Btn variant="primary" onClick={() => {
              if (!selected) return;
              s.updatePath(selected.id, { status: "In Review" });
              s.notify(`"${selected.title}" submitted for human review. Publishing unlocks after approval.`);
            }}>Submit for Review</Btn>}
      </div>
    </section>
  );
}
