import type { InstitutionRoleId } from "../../shared/types/education.types";
export type InstitutionView = "overview" | "analytics" | "students" | "instructors" | "departments" | "cohorts" | "curriculum" | "projects" | "assessments" | "reviews" | "research" | "community" | "skills" | "career-readiness" | "placements" | "reports" | "members" | "settings" | "announcements" | "calendar";
export interface Institution { id: string; name: string; shortName: string; type: string; city: string; country: string; academicYear: string; }
export interface Department { id: string; name: string; code: string; head: string; students: number; activeCohorts: number; learningCompletion: number; projectsCompleted: number; validEvidence: number; }
export interface Student { id: string; name: string; email: string; departmentId: string; cohortId: string; year: string; status: "Active" | "Invited" | "Paused"; completion: number; projects: number; evidence: number; lastActive: string; }
export interface Instructor { id: string; name: string; email: string; departmentId: string; title: string; cohorts: number; students: number; reviewsPending: number; reviewsDone: number; }
export interface Cohort { id: string; code: string; name: string; departmentId: string; instructor: string; students: number; completion: number; program: string; activeProjects: number; status: "Active" | "Starting soon" | "Completed"; capacity?: number; }
export interface CurriculumAssignment { id: string; path: string; cohortId: string; version: string; assignedBy: string; dueDate: string; completion: number; status: "Published" | "Awaiting publication" | "Draft"; }
export interface ProjectAssignment { id: string; title: string; cohortId: string; instructor: string; submissions: number; reviewed: number; deadline: string; status: "Open" | "Reviewing" | "Closed"; }
export interface Assessment { id: string; title: string; cohortId: string; questions: number; attempts: number; averageScore: number; status: "Published" | "Draft" | "Closed"; dueDate: string; }
export interface ReviewItem { id: string; student: string; project: string; cohortId: string; reviewer: string; status: "Awaiting review" | "Accepted" | "Changes requested"; submittedAt: string; }
export interface ResearchAssignment { id: string; collection: string; cohortId: string; papers: number; assignedBy: string; completion: number; }
export interface Announcement { id: string; title: string; body: string; audience: string; status: "Published" | "Scheduled" | "Draft"; dateLabel: string; }
export interface AcademicEvent { id: string; title: string; date: string; kind: "Deadline" | "Assessment" | "Review week" | "Holiday" | "Event"; cohortId?: string; }
export interface Member { id: string; name: string; email: string; roleId: InstitutionRoleId; scope: string; status: "Active" | "Invited"; }
export interface PlacementOutcome { id: string; student: string; departmentId: string; company: string; role: string; status: "Confirmed" | "Reported"; source: string; }
export interface ActivityItem { id: string; text: string; time: string; }
export interface AttentionItem { id: string; title: string; detail: string; action: string; view: InstitutionView; }
export interface SkillCoverage { skill: string; students: number; coverage: number; evidence: number; }
export interface ReportJob { id: string; name: string; format: string; status: "Completed" | "Processing" | "Queued"; createdAt: string; }
export interface InstitutionSettingsState { name: string; city: string; academicYear: string; semester: string; invitePolicy: string; dataRetention: string; studentVisibility: string; brandColor: string; }
