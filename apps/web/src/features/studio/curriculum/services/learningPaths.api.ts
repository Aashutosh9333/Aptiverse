/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const learningPathsEndpoints = {
  list: "/api/v1/curriculum/paths",
  detail: (id: string) => `/api/v1/curriculum/paths/${id}`,
  create: "/api/v1/curriculum/paths",
  update: (id: string) => `/api/v1/curriculum/paths/${id}`,
} as const;

import type { LearningPath } from "../types/curriculum.types";
/** Real client-side metadata export (CSV) of the visible rows. */
export function exportPathsMetadata(paths: LearningPath[]): void {
  const rows = [["id", "title", "category", "difficulty", "courses", "lessons", "status", "version", "updated"],
    ...paths.map((p) => [p.id, p.title, p.category, p.difficulty, p.courses, p.lessons, p.status, p.version, p.updated])];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = "aptiverse-curriculum-metadata.csv"; a.click();
  URL.revokeObjectURL(url);
}
