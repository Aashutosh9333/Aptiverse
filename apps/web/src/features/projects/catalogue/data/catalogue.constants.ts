import type { CatalogueTabKey, ProjectSort } from "../types/projects.types";

// UI constants only — catalogue data itself comes from the API (B02).
export const CATALOGUE_TABS: { key: CatalogueTabKey; label: string }[] = [
  { key: "all", label: "All Projects" },
  { key: "recommended", label: "Recommended" },
  { key: "guided", label: "Guided Projects" },
  { key: "independent", label: "Independent Projects" },
  { key: "mine", label: "My Projects" },
  { key: "saved", label: "Saved Projects" },
  { key: "completed", label: "Completed" },
];

export const DIFFICULTY_OPTIONS = ["Difficulty", "Beginner", "Intermediate", "Advanced"];
export const SORT_OPTIONS: ProjectSort[] = ["Recommended", "Title A–Z", "Newest", "Shortest first"];
export const SORT_TO_PARAM: Record<ProjectSort, string> = {
  Recommended: "recommended",
  "Title A–Z": "title",
  Newest: "newest",
  "Shortest first": "hours",
};
