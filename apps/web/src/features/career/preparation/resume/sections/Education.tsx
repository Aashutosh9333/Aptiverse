"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function Education(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Education</h4><Field label="Education"><input className={input} value={resume.education} onChange={e=>update({education:e.target.value})}/></Field></div>}
