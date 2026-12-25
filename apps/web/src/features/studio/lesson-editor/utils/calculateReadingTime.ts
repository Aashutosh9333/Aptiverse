import type { ContentBlock } from "../types/contentBlock.types";
export function countWords(blocks:ContentBlock[]):number{return blocks.reduce((sum,b)=>sum+((b.title??"")+" "+(b.text??"")+" "+(b.items??[]).join(" ")).split(/\s+/).filter(Boolean).length,0);}
export function calculateReadingTime(blocks:ContentBlock[]):number{return Math.max(1,Math.round(countWords(blocks)/180));}
