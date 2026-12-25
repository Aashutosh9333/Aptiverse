import type {ResumeData,Skill} from "../types/career.types";
export const pct=(n:number,d:number)=>d?Math.round((n/d)*100):0;
export const documentedCount=(s:Skill[])=>s.filter(x=>x.coverage==="Documented").length;
export function resumeToMarkdown(r:ResumeData){return `# ${r.name}\n${r.title} · ${r.location} · ${r.email}\n\n## Summary\n${r.summary}\n\n## Skills\n${r.skills}\n\n## Experience\n${r.experience}\n\n## Projects\n${r.projects}\n\n## Education\n${r.education}\n\n## Certifications\n${r.certifications}\n\n## Links\n${r.links}\n`;}
export function downloadText(filename:string,text:string){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));a.download=filename;a.click();URL.revokeObjectURL(a.href);}
export const heatClass=(v:number)=>v===0?"bg-surface-subtle":v<2?"bg-pill":v<3?"bg-primary/40":"bg-primary";
