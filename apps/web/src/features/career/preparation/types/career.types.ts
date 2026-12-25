export type TabId="overview"|"roadmap"|"skills"|"resume"|"portfolio"|"practice"|"resources"|"analytics";
export type Coverage="Documented"|"In Progress"|"Gap";
export interface Skill{id:string;name:string;category:string;target:string;evidence:string;coverage:Coverage;verified:boolean;next:string}
export interface PrepTask{id:string;title:string;minutes:number;area:string;done:boolean;day:string}
export interface RoadmapStage{id:string;title:string;percent:number;detail:string;milestones:string[]}
export interface Problem{id:string;title:string;topic:string;difficulty:"Easy"|"Medium"|"Hard";status:"Solved"|"Attempted"|"Todo";revision:boolean}
export interface Question{id:string;title:string;category:string;difficulty:string;prompt:string;attempted:boolean}
export interface Resource{id:string;title:string;kind:string;level:string;minutes:number;saved:boolean}
export interface ResumeData{name:string;title:string;email:string;location:string;summary:string;skills:string;experience:string;projects:string;education:string;certifications:string;links:string;template:string;targetJob:string}
export interface Suggestion{id:string;title:string;detail:string;applied:boolean}
export interface Kpi{label:string;value:string;sub:string}
export interface ChecklistItem{label:string;status:string}
export interface UpcomingItem{title:string;when:string}
export interface ActivityPoint{day:string;hours:number}
export interface RoleOption{id:string;title:string;description?:string}
export interface ModuleItem{title:string;value:string;percent:number;tab:TabId}
export type CareerMode="demo"|"live";
