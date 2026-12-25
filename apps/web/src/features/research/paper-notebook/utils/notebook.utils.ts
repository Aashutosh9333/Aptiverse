export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
export function calculateReadingProgress(page:number,total:number){return clamp(Math.round((page/total)*100),0,100)}
export function normalizeCoordinates(x:number,y:number,w:number,h:number){return{x:clamp(x/w,0,1),y:clamp(y/h,0,1)}}
export function transformAnnotationBounds(b:{x:number;y:number;w:number;h:number},zoom:number){return{x:b.x*zoom,y:b.y*zoom,w:b.w*zoom,h:b.h*zoom}}
export function resolveTextAnchor(quote:string,text:string){const i=text.indexOf(quote.slice(0,40));return{found:i>=0,index:i}}
export function extractDocumentOutline<T extends{label:string;page:number}>(items:T[]){return items.map(i=>({label:i.label,page:i.page}))}
export function attentionWeights(scores:number[],dk:number){const safe=scores.map(s=>Number.isFinite(s)?Math.min(20,Math.max(-20,s)):0);const d=Number.isFinite(dk)&&dk>0?dk:1;const scaled=safe.map(s=>s/Math.sqrt(d));const m=Math.max(...scaled,0);const e=scaled.map(s=>Math.exp(s-m));const t=e.reduce((a,b)=>a+b,0)||1;return e.map(x=>x/t)}
export function formatCitation(style:string){const a="Vaswani, A., et al.";const t="Attention Is All You Need";
 if(style==="BibTeX")return `@inproceedings{vaswani2017attention,\n  title={${t}},\n  author={Vaswani, Ashish and others},\n  booktitle={NeurIPS},\n  year={2017}\n}`;
 if(style==="MLA")return `${a} "${t}." NeurIPS, 2017.`;
 if(style==="IEEE")return `A. Vaswani et al., "${t}," in NeurIPS, 2017.`;
 return `${a} (2017). ${t}. NeurIPS. https://arxiv.org/abs/1706.03762`;}
