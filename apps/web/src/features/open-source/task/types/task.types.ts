// P09 Task Brief — shared types for the task brief feature.

/** A labelled requirement row, e.g. ["FR-01", "Progress value: …"]. */
export type Requirement = readonly [id: string, text: string];

/** A two-column specification table row. */
export type SpecRow = readonly [area: string, specification: string];

/** A label/value row rendered in the sidebar detail lists. */
export type DetailRow = readonly [label: string, value: string];

/** One demo state of the expected CourseProgress behaviour. */
export interface ProgressDemoItem {
  label: string;
  value: number;
}
