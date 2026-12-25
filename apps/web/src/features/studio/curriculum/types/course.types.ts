import type { ContentStatus } from "./curriculum.types";
export interface Course {
  id: string; title: string; category: string; difficulty: string; modules: number;
  lessons: number; hours: number; status: ContentStatus; version: string; updated: string;
  usedInPaths: string[]; prerequisites: string[]; description: string; slug?: string; revision?: number;
}
