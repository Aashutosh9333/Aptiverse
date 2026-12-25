// P16 Project Workspace domain types (view models over the B02 API).
export type WorkspaceTab =
  | "Overview" | "Milestones" | "Requirements" | "Architecture" | "Repository"
  | "Notes" | "Testing" | "Deliverables" | "Reviews";

export type DialogKind =
  | "repo" | "adr" | "testcase" | "deliverable"
  | "submit" | "archive" | "note" | "task";

export type DrawerState = string | null;

export type MilestoneStatus = "Completed" | "In Progress" | "Pending";

export interface Milestone {
  id: string;
  n: number;
  title: string;
  description: string;
  status: MilestoneStatus;
  tasks: string;
  tasksDone: number;
  tasksTotal: number;
  time: string;
}

export interface MilestoneTask {
  id: string;
  label: string;
  done: boolean;
  status: string;
  required: boolean;
  custom?: boolean;
}

export interface SubmissionCheck {
  key: string;
  label: string;
  done: boolean;
  detail: string;
}

export interface SubmissionReadiness {
  ready: boolean;
  passed: number;
  total: number;
  missing: string[];
}

export interface ProjectNote {
  id: string;
  t: string;
  when: string;
}

export interface ActivityItem {
  id: string;
  t: string;
  when: string;
}

export interface ProjectResource {
  id: string;
  t: string;
  s: string;
  url: string | null;
}

export interface RepositoryInfo {
  fullName: string;
  branch: string;
  url: string | null;
  connected: boolean;
  statsAvailable: boolean;
  statsNote: string;
  deploymentUrl: string | null;
  readmeUrl: string | null;
}

export interface ProjectMeta {
  id: string;
  slug: string;
  category: string;
  level: string;
  kind: string;
  status: string;
  title: string;
  description: string;
  techStack: string[];
  estimatedHours: string;
  verified: boolean;
  submissionStatus: string | null;
  isPersonal: boolean;
}

export interface ArchitectureLayer { label: string; value: string }
export interface ArchitectureFact { label: string; value: string }

export interface WorkspaceItemView {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionView {
  id: string;
  status: string;
  criteriaPassed: number;
  revisions: {
    id: string; n: number; repositoryUrl: string | null;
    deploymentUrl: string | null; readmeUrl: string | null;
    summary: string; createdAt: string;
  }[];
  feedback: {
    id: string; category: string; text: string;
    response: string | null; resolved: boolean; createdAt: string;
  }[];
  evidence: { id: string; reviewerName: string; criteriaPassed: number } | null;
  verified: boolean;
}

export interface InputDialogProps {
  onClose: () => void;
  onSave: (value: string) => void;
}

export interface ConfirmDialogProps {
  onClose: () => void;
  onConfirm: () => void;
}
