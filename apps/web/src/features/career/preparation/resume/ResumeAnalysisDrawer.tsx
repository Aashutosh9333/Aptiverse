"use client";
import { btnPrimary, Drawer } from "../components/career-ui";
import { ResumeChecklist } from "./ResumeChecklist";
import { ResumeSuggestions } from "./ResumeSuggestions";
import { usePrep } from "../store/preparation-ui.store";
import { useResumeStore } from "../store/resume-editor.store";
import { useCareerMutations } from "../hooks/useCareer";

export function ResumeAnalysisDrawer() {
  const set = usePrep((s) => s.set);
  const analysis = useResumeStore((s) => s.analysis);
  const { analyzeResume, analyzing, live } = useCareerMutations();
  return (
    <Drawer title="Resume Analysis" onClose={() => set({ overlay: null })}>
      <div className="space-y-4">
        <p className="text-sm text-muted">
          {live
            ? "Server analysis of your saved resume — a checklist score, not an ATS guarantee."
            : "Local checklist analysis of the demo draft — not an ATS guarantee."}
        </p>
        {live && (
          <button className={btnPrimary} disabled={analyzing} onClick={analyzeResume}>
            {analyzing ? "Analyzing…" : analysis ? "Re-run Analysis" : "Analyze Resume"}
          </button>
        )}
        {live && analysis ? (
          <div className="space-y-3 text-sm">
            <p className="text-ink">
              <b>ATS checklist score: {Math.round(analysis.ats.score)}%</b>
              <span className="block text-xs text-muted">
                Methodology {analysis.methodologyVersion}
              </span>
            </p>
            {analysis.findings.length === 0 ? (
              <p className="text-muted">No findings — nothing flagged.</p>
            ) : (
              <ul className="space-y-2">
                {analysis.findings.map((f, i) => (
                  <li key={`${f.code}-${i}`} className="rounded-xl border border-border p-3">
                    <span className="font-medium text-ink">{f.severity}</span>
                    <span className="block text-muted">{f.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            <ResumeChecklist />
            <ResumeSuggestions />
          </>
        )}
      </div>
    </Drawer>
  );
}
