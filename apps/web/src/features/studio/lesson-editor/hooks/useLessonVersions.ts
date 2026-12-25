"use client";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { lessonVersionsApi } from "../services/lessonVersions.api";
export function useLessonVersions() {
  const versions = useLessonEditorStore((s) => s.versions);
  return { versions, remote: lessonVersionsApi };
}
