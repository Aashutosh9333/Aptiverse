import type { ContentBlock } from "./contentBlock.types";
export interface LessonMeta { title:string; code:string; status:string; version:string; publishedVersion:string; author:string; lessonType:string; difficulty:string; duration:string; language:string; track:string; slug:string; tags:string[]; }
export interface LessonDocument { meta: LessonMeta; blocks: ContentBlock[]; objectives: string[]; requirements: {label:string;required:boolean;done:boolean}[]; }
export interface NavigatorLesson { id:string; title:string; status:string; }
export interface NavigatorModule { id:string; title:string; lessons: NavigatorLesson[]; }
export interface LessonResource { id:string; title:string; kind:string; url:string; }
export interface ReviewComment { id:string; blockId:string; author:string; role:string; text:string; resolved:boolean; createdAt:string; }
