"use client";
import {useResumeStore} from "../store/resume-editor.store";
const secs=[["personal","Personal Information"],["summary","Professional Summary"],["skills","Technical Skills"],["experience","Work Experience"],["projects","Engineering Projects"],["education","Education"],["certifications","Certifications"],["links","Professional Links"]];
export function ResumeSectionNavigator(){const{section,setSection}=useResumeStore();
 return <nav className="space-y-1">{secs.map(([id,label])=><button key={id} onClick={()=>setSection(id)} className={"block w-full rounded-lg px-3 py-2 text-left text-sm "+(section===id?"bg-pill font-semibold text-primary-strong":"text-ink hover:bg-surface-subtle")}>{label}</button>)}</nav>}
