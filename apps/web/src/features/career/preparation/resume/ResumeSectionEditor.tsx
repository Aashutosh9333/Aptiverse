"use client";
import {useResumeStore} from "../store/resume-editor.store";
import {PersonalInformation} from "./sections/PersonalInformation";import {ProfessionalSummary} from "./sections/ProfessionalSummary";
import {TechnicalSkills} from "./sections/TechnicalSkills";import {WorkExperience} from "./sections/WorkExperience";
import {EngineeringProjects} from "./sections/EngineeringProjects";import {Education} from "./sections/Education";
import {Certifications} from "./sections/Certifications";import {ProfessionalLinks} from "./sections/ProfessionalLinks";
const map:Record<string,React.ComponentType>={personal:PersonalInformation,summary:ProfessionalSummary,skills:TechnicalSkills,experience:WorkExperience,projects:EngineeringProjects,education:Education,certifications:Certifications,links:ProfessionalLinks};
export function ResumeSectionEditor(){const section=useResumeStore(s=>s.section);const C=map[section]||PersonalInformation;return <C/>}
