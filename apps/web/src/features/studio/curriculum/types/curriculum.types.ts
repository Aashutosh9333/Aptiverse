export type ContentStatus = "Published" | "Draft" | "In Review" | "Changes Requested" | "Archived" | "Ready";
export type NodeKind = "course" | "module" | "topic" | "lesson" | "exercise" | "resource";
export type StudioTab = "paths" | "courses" | "modules" | "lessons" | "exercises" | "resources" | "reviews" | "archived";
export interface LearningPath {
  id: string; title: string; category: string; difficulty: string; author: string;
  courses: number; modules: number; lessons: number; exercises: number; hours: number;
  status: ContentStatus; version: string; draftVersion?: string; updated: string; archived?: boolean;
  description: string; objectives: string[]; slug?: string; revision?: number;
}
export interface TreeNode {
  id: string; kind: NodeKind; title: string; meta?: string; status?: ContentStatus;
  prerequisites?: string[]; children?: TreeNode[];
}
export interface QualityCheck { id: string; label: string; passed: boolean; detail: string }
export interface VersionRecord {
  version: string; status: ContentStatus; date: string; author: string; notes: string;
  courses: number; lessons: number; learners: number;
}
export interface StudioResource { id: string; title: string; kind: string; url: string; status: ContentStatus; linkStatus: "Verified" | "Unchecked" | "Broken"; usedIn: string }
export interface LessonRecord { id: string; title: string; module: string; difficulty: string; minutes: number; status: ContentStatus; updated: string; slug?: string; moduleId?: string | null; revision?: number }
export interface AiGenerationJob { id: string; topic: string; status: "Queued" | "Generating" | "Ready for review" | "Accepted as draft"; created: string }
