"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function EngineeringProjects(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Engineering Projects</h4><Field label="Projects"><textarea rows={4} className={input} value={resume.projects} onChange={e=>update({projects:e.target.value})}/></Field></div>}
