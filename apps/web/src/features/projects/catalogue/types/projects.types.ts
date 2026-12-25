export type ProjectLevel = "Beginner" | "Intermediate" | "Advanced";
export type ProjectMode = "Guided" | "Independent";
export type CatalogueTabKey =
  | "all" | "recommended" | "guided" | "independent"
  | "mine" | "saved" | "completed";
export type ProjectSort = "Recommended" | "Title A–Z" | "Newest" | "Shortest first";
export type CatalogueDialog = "start" | "create" | "archive" | null;

export interface Project {
  id: string;
  slug: string;
  title: string;
  desc: string;
  cat: string;
  level: ProjectLevel;
  tech: string[];
  hours: string;
  milestones: number;
  mode: ProjectMode;
  recommended?: boolean;
  recommendationReasons: string[];
  prerequisiteSkills: string[];
  skills: string[];
  saved: boolean;
  enrolled: boolean;
  enrollmentStatus: string | null;
  progressPct: number | null;
  isPersonal: boolean;
}

export interface ActiveProject {
  id: string;
  slug: string;
  title: string;
  tech: string;
  level: ProjectLevel;
  done: number;
  total: number;
  current: string;
  last: string;
  status: string;
  verified: boolean;
}

export interface CatalogueCounts {
  all: number;
  guided: number;
  independent: number;
  mine: number;
  saved: number;
  completed: number;
  verified: number;
  active: number;
}
