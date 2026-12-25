import type { InstitutionRole, PermissionId, PermissionMatrix } from "../types/education.types";
/** Institution roles are separate from platform-level administrator roles (P30). Server must enforce scope per institution. */
export const INSTITUTION_ROLES: InstitutionRole[] = [
  { id: "owner", name: "Institution Owner", responsibility: "Ownership and governance", scope: "Institution" },
  { id: "administrator", name: "Institution Administrator", responsibility: "Academic administration", scope: "Institution" },
  { id: "department-head", name: "Department Head", responsibility: "Department oversight", scope: "Department" },
  { id: "instructor", name: "Instructor", responsibility: "Teaching and assignments", scope: "Assigned cohorts" },
  { id: "teaching-assistant", name: "Teaching Assistant", responsibility: "Teaching support", scope: "Assigned resources" },
  { id: "academic-coordinator", name: "Academic Coordinator", responsibility: "Curriculum and academic scheduling", scope: "Authorized programs" },
  { id: "placement-coordinator", name: "Placement Coordinator", responsibility: "Career preparation and outcomes", scope: "Authorized students" },
  { id: "research-coordinator", name: "Research Coordinator", responsibility: "Academic research resources", scope: "Authorized collections" },
  { id: "engineering-reviewer", name: "Engineering Reviewer", responsibility: "Technical evaluation", scope: "Assigned submissions" },
  { id: "student", name: "Student", responsibility: "Learning and engineering activities", scope: "Own and shared records" },
  { id: "auditor", name: "Auditor", responsibility: "Authorized report inspection", scope: "Read-only" },
];
export const PERMISSIONS: { id: PermissionId; label: string }[] = [
  { id: "overview.view", label: "View overview" }, { id: "students.manage", label: "Manage students" },
  { id: "instructors.manage", label: "Manage instructors" }, { id: "departments.manage", label: "Manage departments" },
  { id: "cohorts.manage", label: "Manage cohorts" }, { id: "curriculum.assign", label: "Assign curriculum" },
  { id: "projects.assign", label: "Assign projects" }, { id: "assessments.manage", label: "Manage assessments" },
  { id: "reviews.evaluate", label: "Evaluate reviews" }, { id: "research.assign", label: "Assign research" },
  { id: "career.manage", label: "Manage career prep" }, { id: "placements.view", label: "View placements" },
  { id: "analytics.view", label: "View analytics" }, { id: "reports.export", label: "Export reports" },
  { id: "members.manage", label: "Manage members" }, { id: "settings.manage", label: "Manage settings" },
  { id: "announcements.publish", label: "Publish announcements" }, { id: "calendar.manage", label: "Manage calendar" },
  { id: "audit.view", label: "View audit history" },
];
const ALL = PERMISSIONS.map((p) => p.id);
export const DEFAULT_MATRIX: PermissionMatrix = {
  owner: ALL,
  administrator: ALL,
  "department-head": ["overview.view", "students.manage", "instructors.manage", "cohorts.manage", "curriculum.assign", "projects.assign", "assessments.manage", "analytics.view", "reports.export", "announcements.publish", "calendar.manage"],
  instructor: ["overview.view", "cohorts.manage", "curriculum.assign", "projects.assign", "assessments.manage", "reviews.evaluate", "research.assign", "announcements.publish"],
  "teaching-assistant": ["overview.view", "assessments.manage", "reviews.evaluate"],
  "academic-coordinator": ["overview.view", "cohorts.manage", "curriculum.assign", "assessments.manage", "analytics.view", "calendar.manage", "announcements.publish"],
  "placement-coordinator": ["overview.view", "career.manage", "placements.view", "analytics.view", "reports.export", "announcements.publish"],
  "research-coordinator": ["overview.view", "research.assign", "analytics.view", "announcements.publish"],
  "engineering-reviewer": ["overview.view", "reviews.evaluate"],
  student: ["overview.view"],
  auditor: ["overview.view", "analytics.view", "reports.export", "audit.view", "placements.view"],
};
export function roleName(id: string): string { return INSTITUTION_ROLES.find((r) => r.id === id)?.name ?? id; }
