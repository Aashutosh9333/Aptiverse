"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function TechnicalSkills(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Technical Skills</h4><Field label="Skills"><input className={input} value={resume.skills} onChange={e=>update({skills:e.target.value})}/></Field></div>}
