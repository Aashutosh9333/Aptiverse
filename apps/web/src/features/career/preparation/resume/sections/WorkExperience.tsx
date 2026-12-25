"use client";import {input,Field} from "../../components/career-ui";
import {useResumeStore} from "../../store/resume-editor.store";
export function WorkExperience(){const{resume,update}=useResumeStore();
 return <div className="space-y-3"><h4 className="font-semibold text-ink">Work Experience</h4><Field label="Experience"><textarea rows={4} className={input} value={resume.experience} onChange={e=>update({experience:e.target.value})}/></Field></div>}
