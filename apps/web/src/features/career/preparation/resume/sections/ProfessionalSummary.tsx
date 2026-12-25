"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function ProfessionalSummary(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Professional Summary</h4><Field label="Summary"><textarea rows={4} className={input} value={resume.summary} onChange={e=>update({summary:e.target.value})}/></Field></div>}
