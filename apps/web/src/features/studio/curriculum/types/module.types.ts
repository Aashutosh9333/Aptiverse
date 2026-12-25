import type { ContentStatus } from "./curriculum.types";
export interface ModuleRecord {
  id: string; title: string; course: string; courseId?: string; revision?: number; topics: number; lessons: number;
  status: ContentStatus; objectives: string[]; prerequisites: string[];
}
export interface TopicRecord { id: string; title: string; module: string; lessons: number; status: ContentStatus }
