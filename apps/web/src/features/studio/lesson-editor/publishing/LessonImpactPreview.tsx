"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
export default function LessonImpactPreview(){
  const s=useLessonEditorStore();
  return <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4 text-sm text-ink">
    <p className="font-semibold">Learner impact</p>
    <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
      <li>{s.doc.meta.version} replaces {s.doc.meta.publishedVersion} for new learners after publishing.</li>
      <li>Existing learners keep their progress; version-aware enrollment protects completion records.</li>
      <li>{s.doc.blocks.length} blocks, {s.doc.objectives.length} objectives, {s.attachedResources.length} attached resources.</li>
    </ul></div>;
}
