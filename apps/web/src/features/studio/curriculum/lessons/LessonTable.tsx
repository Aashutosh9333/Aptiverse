"use client";
import { useState } from "react";
import { StatusBadge } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { LessonEditorLink } from "./LessonEditorLink";
import { LessonMetadataForm } from "./LessonMetadataForm";
export function LessonTable() {
  const s = useCurriculumStore();
  const [editing, setEditing] = useState<string | null>(null);
  const lesson = s.lessons.find((l) => l.id === editing);
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full sm:min-w-[680px] text-left">
          <thead><tr className="text-xs font-semibold text-muted">
            <th className="px-4 py-3">Lesson</th><th className="px-4 py-3">Module</th><th className="px-4 py-3">Difficulty</th>
            <th className="px-4 py-3">Duration</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
          </tr></thead>
          <tbody>
            {s.lessons.map((l) => (
              <tr key={l.id} className="border-t border-border">
                <td className="px-4 py-3"><p className="font-display text-sm font-bold text-ink">{l.title}</p><p className="text-xs text-muted">{l.id} · Updated {l.updated}</p></td>
                <td className="px-4 py-3 text-sm text-muted">{l.module}</td>
                <td className="px-4 py-3 text-sm text-muted">{l.difficulty}</td>
                <td className="px-4 py-3 text-sm text-muted">{l.minutes} min</td>
                <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3">
                  <LessonEditorLink lessonId={l.id} />
                  <button onClick={() => setEditing(editing === l.id ? null : l.id)} className="text-sm font-semibold text-muted hover:text-ink">Metadata</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-border px-4 py-3 text-xs text-muted">Showing {s.lessons.length} lessons. Detailed authoring happens in the P29 Lesson Editor.</p>
      </div>
      {lesson && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <h3 className="mb-3 font-display text-sm font-bold text-ink">Lesson Metadata — {lesson.title}</h3>
          <LessonMetadataForm lesson={lesson} onSave={(patch) => {
            s.updateLesson(lesson.id, patch); setEditing(null);
          }} />
        </div>
      )}
    </div>
  );
}
