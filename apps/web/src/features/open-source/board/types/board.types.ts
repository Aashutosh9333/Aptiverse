// P08 board view types. Task itself lives with the catalogue in
// data/tasks.mock.ts; these unions type the tab / source-switch state.
export type BoardTab =
  | "Discover Tasks"
  | "Explore Projects"
  | "My Contributions"
  | "Saved Opportunities"
  | "My Reviews";

export type SourceFilter = "All Opportunities" | "Aptiverse Tasks" | "GitHub Issues";
