"use client";
import { btn, input, card, Field } from "../components/career-ui";
import { useResumeStore } from "../store/resume-editor.store";
import { useCareerMutations } from "../hooks/useCareer";

export function TargetedResumeEditor() {
  const { resume, update } = useResumeStore();
  const { tailorResume, tailoring, live } = useCareerMutations();
  return (
    <section className={card}>
      <h4 className="font-semibold text-ink">Job-Specific Resume</h4>
      <p className="text-sm text-muted">
        Tailor this draft for one job without changing your master resume
        {live ? "." : " (demo)."}
      </p>
      <div className="mt-2">
        <Field label="Target job (title · company, or paste a job description)">
          <input
            className={input} value={resume.targetJob}
            onChange={(e) => update({ targetJob: e.target.value })}
            placeholder="Junior Full-Stack Developer · StackLabs"
          />
        </Field>
      </div>
      {resume.targetJob && (
        <p className="mt-2 text-sm text-success-strong">
          Tailoring active for {resume.targetJob} — mirror its keywords in Skills and Projects.
        </p>
      )}
      {live && (
        <button
          className={btn + " mt-3"} disabled={tailoring || !resume.targetJob}
          onClick={tailorResume}
        >
          {tailoring ? "Tailoring…" : "Tailor Resume for This Job"}
        </button>
      )}
    </section>
  );
}
