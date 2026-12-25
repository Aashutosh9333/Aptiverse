export type CohortTab="overview"|"students"|"curriculum"|"assignments"|"projects"|"assessments"|"reviews"|"research"|"discussions"|"calendar"|"analytics"|"settings";
export interface CohortInfo{id:string;code:string;name:string;department:string;semester:number;academicYear:string;start:string;end:string;capacity:number;enrolled:number;currentWeek:number;durationWeeks:number;learningPath:string;status:string}
export interface Student{id:string;name:string;email:string;roll:string;progress:number;assignments:number;projects:number;evidence:number;attendance:number;status:"Active"|"At risk"|"Invited"|"On leave";lastActive:string;team:string}
export interface Phase{weeks:string;title:string;state:"Completed phase"|"Current phase"|"Upcoming";progress:number;modules:string[]}
export interface Assignment{id:string;title:string;type:string;due:string;status:"Published"|"Draft"|"Closed"|"Scheduled";submitted:number;total:number;points:number;phase:string;instructions:string}
export interface Submission{id:string;assignmentId:string;student:string;submittedAt:string;status:"Submitted"|"Late"|"Graded"|"Changes requested";grade?:number;feedback?:string;repo:string}
export interface Team{id:string;name:string;project:string;members:string[];milestone:string;progress:number;mentor:string}
export interface Project{id:string;title:string;kind:string;instances:number;submitted:number;due:string;status:string}
export interface Assessment{id:string;title:string;kind:string;date:string;status:"Closed"|"Open"|"Draft"|"Scheduled";attempts:number;average:number;maxScore:number;questions:number}
export interface ReviewItem{id:string;student:string;project:string;reviewer:string;status:"Pending"|"In review"|"Accepted"|"Changes requested";submitted:string;evidence:string}
export interface ResearchAssignment{id:string;paper:string;venue:string;due:string;reflections:number;total:number;status:string}
export interface CohortEvent{id:string;title:string;date:string;kind:string;detail:string}
export interface Announcement{id:string;title:string;body:string;status:"Published"|"Scheduled"|"Draft";date:string;audience:string}
export interface SupportPlan{id:string;studentId:string;goal:string;actions:string;mentor:string;reviewDate:string;followUps:{date:string;note:string}[]}
export interface DiscussionPost{id:string;author:string;title:string;body:string;replies:number;tag:string;time:string}
export interface TeachingMember{name:string;role:string;load:string}
