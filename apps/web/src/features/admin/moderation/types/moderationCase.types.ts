export type CaseStatus = "Under Review" | "Escalated" | "Decision Recorded" | "Pending Approval" | "Resolved" | "Reopened" | "Merged";
export type CasePriority = "High" | "Medium" | "Low";
export interface ModerationCase {
  id: string; title: string; issue: string; category: string;
  status: CaseStatus; priority: CasePriority; assigned: boolean;
  createdAt: string; updatedAt: string; assignedModerator: string; assignedTeam: string;
  collaborators: string[]; finding: string; version: number;
}
export interface ChecklistItem { id: string; label: string; done: boolean; }
export interface CaseNote { id: string; author: string; time: string; body: string; }
export interface TimelineEvent { id: string; time: string; kind: "report" | "note" | "decision" | "system" | "appeal" | "enforcement" | "assignment"; title: string; detail: string; }
export interface AuditEntry { id: string; time: string; actor: string; action: string; detail: string; }
export interface PolicyRef { id: string; code: string; title: string; version: string; summary: string; body: string[]; }
export interface RelatedCase { id: string; title: string; category: string; status: string; }
export interface InfoRequest { id: string; recipient: string; subject: string; body: string; dueDate: string; status: "Sent" | "Answered"; time: string; }
