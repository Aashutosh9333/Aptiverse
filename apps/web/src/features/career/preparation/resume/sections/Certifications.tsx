"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function Certifications(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Certifications</h4><Field label="Certifications"><input className={input} value={resume.certifications} onChange={e=>update({certifications:e.target.value})}/></Field></div>}
