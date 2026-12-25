// P10 Submission Timeline — shared types for the submission feature.

/** A label/value row rendered in the sidebar detail lists. */
export type DetailRow = readonly [label: string, value: string];

/** A label/value pair in a revision meta grid. */
export type MetaItem = readonly [label: string, value: string];

/** One summary stat card above the tabs. */
export interface SubmissionStat {
  label: string;
  value: string;
  sub: string;
}

/** One row of the previous-review checklist in the sidebar. */
export type ChecklistItem = readonly [label: string, done: boolean];
