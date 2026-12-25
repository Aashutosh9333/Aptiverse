"use client";
import { btn, btnPrimary, card } from "../components/career-ui";
import { ResumeSectionNavigator } from "./ResumeSectionNavigator";
import { ResumeSectionEditor } from "./ResumeSectionEditor";
import { ResumeLivePreview } from "./ResumeLivePreview";
import { TargetedResumeEditor } from "./TargetedResumeEditor";
import { usePrep } from "../store/preparation-ui.store";
import { useResumeStore } from "../store/resume-editor.store";
import { useCareerMutations } from "../hooks/useCareer";
import { useState } from "react";

const SAVE_LABEL: Record<string, string> = {
  demo: "demo draft, local only",
  none: "no resume yet",
  saved: "all changes saved",
  unsaved: "unsaved changes…",
  saving: "saving…",
  error: "save failed — keep editing to retry",
};

export function ResumeBuilder() {
  const set = usePrep((s) => s.set);
  const mode = usePrep((s) => s.mode);
  const resumeId = useResumeStore((s) => s.resumeId);
  const saveState = useResumeStore((s) => s.saveState);
  const docTitle = useResumeStore((s) => s.docTitle);
  const { createResume, creatingResume, live } = useCareerMutations();
  const [preview, setPreview] = useState(false);
  if (live && !resumeId) {
    return (
      <section className={card + " text-center"}>
        <h3 className="font-display text-lg font-bold text-ink">No resume yet</h3>
        <p className="text-sm text-muted">
          Create your first resume — edits autosave to your account.
        </p>
        <button
          className={btnPrimary + " mt-3"} disabled={creatingResume}
          onClick={createResume}
        >
          {creatingResume ? "Creating…" : "Create Resume"}
        </button>
      </section>
    );
  }
  if (preview) {
    return (
      <div className="space-y-3">
        <button className={btn} onClick={() => setPreview(false)}>← Back to Editor</button>
        <ResumeLivePreview full />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Resume Builder{docTitle ? ` · ${docTitle}` : ""}
            </h3>
            <p className="text-sm text-muted">
              Three-pane editor · edits update the live preview ·{" "}
              {mode === "live" ? SAVE_LABEL[saveState] : SAVE_LABEL.demo}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={() => set({ overlay: "templates" })}>Templates</button>
            <button className={btn} onClick={() => set({ overlay: "analysis" })}>Analysis</button>
            <button className={btn} onClick={() => set({ overlay: "versions" })}>Version History</button>
            <button className={btn} onClick={() => setPreview(true)}>Preview</button>
            <button className={btnPrimary} onClick={() => set({ overlay: "export" })}>Export</button>
          </div>
        </div>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-[200px_1fr_1fr]">
        <section className={card}><ResumeSectionNavigator /></section>
        <section className={card}><ResumeSectionEditor /></section>
        <ResumeLivePreview />
      </div>
      <TargetedResumeEditor />
    </div>
  );
}
