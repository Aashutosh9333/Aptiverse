import type { ContentBlock } from "../types/contentBlock.types";
export interface OutlineItem{id:string;title:string;level:number}
export function generateLessonOutline(blocks:ContentBlock[]):OutlineItem[]{return blocks.filter(b=>b.type==="heading").map(b=>({id:b.id,title:b.title??"Untitled heading",level:2}));}
