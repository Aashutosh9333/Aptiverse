import type { WorkspaceTab } from "../types/workspace.types";

// UI constants only — workspace data itself comes from the API (B02).
export const WORKSPACE_TABS: WorkspaceTab[] = [
  "Overview", "Milestones", "Requirements", "Architecture", "Repository",
  "Notes", "Testing", "Deliverables", "Reviews",
];
