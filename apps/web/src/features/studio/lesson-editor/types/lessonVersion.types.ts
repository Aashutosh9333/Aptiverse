import type { ContentBlock } from "./contentBlock.types";
export interface LessonVersion { id:string; label:string; status:"Published"|"Draft"|"Archived"; author:string; createdAt:string; summary:string; blocks:ContentBlock[]; }
export interface VersionDiff { added:string[]; removed:string[]; changed:string[]; }
