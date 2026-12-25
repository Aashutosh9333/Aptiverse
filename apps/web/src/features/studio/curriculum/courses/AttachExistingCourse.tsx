"use client";
import { useState } from "react";
import { Btn, inputCls, labelCls } from "../components/studio-ui";
import { useCourses } from "../hooks/useCourses";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function AttachExistingCourse() {
  const { all } = useCourses();
  const { selected } = useLearningPaths();
  const s = useCurriculumStore();
  const [courseId, setCourseId] = useState(all[0]?.id ?? "");
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-display text-sm font-bold text-ink">Attach Existing Course</h3>
      <p className="mt-1 text-xs text-muted">Reuse a course in “{selected?.title}” by reference — no copy is created.</p>
      <div className="mt-3 flex gap-2">
        <label className="flex-1"><span className={labelCls}>Course</span>
          <select className={inputCls} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            {all.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.id})</option>)}
          </select></label>
        <div className="self-end"><Btn variant="primary" onClick={() => {
          const course = all.find((c) => c.id === courseId);
          if (!course || !selected) return;
          s.addNode(null, "course", course.title);
          
        }}>Attach</Btn></div>
      </div>
    </div>
  );
}
