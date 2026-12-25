import type { VersionRecord } from "../types/curriculum.types";
export interface VersionDiff { label: string; from: string; to: string; changed: boolean }
export function compareVersions(a: VersionRecord, b: VersionRecord): VersionDiff[] {
  const row = (label: string, from: string | number, to: string | number): VersionDiff =>
    ({ label, from: String(from), to: String(to), changed: String(from) !== String(to) });
  return [
    row("Status", a.status, b.status), row("Courses", a.courses, b.courses),
    row("Lessons", a.lessons, b.lessons), row("Learners on version", a.learners, b.learners),
    row("Release notes", a.notes, b.notes),
  ];
}
