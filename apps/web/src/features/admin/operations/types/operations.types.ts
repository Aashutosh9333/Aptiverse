export type AdminViewId =
  | "overview" | "analytics" | "users" | "organizations" | "content"
  | "engineering" | "hiring" | "moderation" | "appeals" | "system-health"
  | "incidents" | "background-jobs" | "ai-usage" | "security-events"
  | "roles" | "audit-logs" | "feature-flags" | "platform-settings"
  | "announcements" | "support";

export interface PlatformMetric {
  id: string; label: string; value: string; sub: string; tone?: "success" | "error" | "muted";
}
export interface ActivityPoint { label: string; activeUsers: number; registrations: number; learning: number; submissions: number; }
export interface ModuleActivity { module: string; metric: string; current: number; change: number; }

export type AccountStatus = "Active" | "Restricted" | "Suspended" | "Pending verification";
export interface AdminUser {
  id: string; name: string; email: string | null; role: string;
  emailVerified?: boolean; twoFactorEnabled?: boolean; platformRoles?: string[];
  registered: string; status: AccountStatus; lastActive: string;
  submissions: number; evidence: number; reports: number;
  restrictionReason?: string;
}

export interface Organization {
  id: string; name: string; type: "Learning" | "Hiring" | "Open Source" | "Institution";
  members: number; jobs: number; status: "Verified" | "Pending" | "Suspended";
  created: string; owner: string; risk: "Low" | "Medium" | "High";
}

export interface ContentItem {
  id: string; title: string; kind: "Learning path" | "Course" | "Lesson" | "Resource";
  author: string; status: "Published" | "In Review" | "Draft" | "Changes Requested" | "Hidden";
  learners: number; updated: string; reports: number;
  targetType?: string; enforcementId?: string | null;
}

export interface SubmissionRow {
  id: string; task: string; contributor: string; status: string;
  reviewer: string; waiting: string; criteria: string;
}
export interface ReviewerWorkload { name: string; active: number; capacity: number; completed30d: number; medianHours: number; }
export interface EvidenceRow { id: string; title: string; owner: string; status: "Valid" | "Revoked" | "Under review"; issued: string; }

export interface Employer { id: string; name: string; jobs: number; applications: number; status: "Verified" | "Pending" | "Suspended"; hires: number; }
export interface JobListingRow {
  id: string; title: string; company: string; status: "Published" | "Paused" | "Closed" | "Flagged";
  applications: number; reports: number; posted: string;
}

export type CasePriority = "High" | "Medium" | "Low";
export interface ModerationCase {
  id: string; title: string; category: string; priority: CasePriority;
  status: "Awaiting review" | "In investigation" | "Action taken" | "Closed";
  assignee: string; reportedAt: string; reports: number;
}
export interface Appeal {
  id: string; caseId: string; appellant: string; reason: string;
  status: "Pending" | "Upheld" | "Overturned"; submitted: string;
}

export interface BackgroundJob {
  id: string; name: string; queue: string;
  status: "Queued" | "Running" | "Completed" | "Failed";
  attempts: number; startedAt: string; duration: string; error?: string;
}

export interface AiUsageRow { feature: string; requests: number; tokens: number; costUsd: number; users: number; }
export interface FeatureFlag {
  id: string; key: string; name: string; description: string;
  enabled: boolean; rollout: number; environment: "Production" | "Staging";
  updatedBy: string; updatedAt: string; version?: number;
}
export interface FeatureFlagVersion { id: string; flagKey: string; change: string; by: string; at: string; }

export interface Announcement {
  id: string; title: string; audience: string; status: "Published" | "Scheduled" | "Draft";
  publishedAt: string; author: string; body: string; version?: number;
}

export interface SupportMessage { from: string; at: string; body: string; internal?: boolean; }
// B11 lifecycle labels (bootstrap aggregate only; the ticket workspace
// itself is server-queried in support/SupportManagement).
export interface SupportTicket {
  id: string; subject: string; requester: string; category: string;
  priority: CasePriority;
  status: "Open" | "Assigned" | "In Progress" | "Waiting User" | "Waiting Internal" | "Resolved" | "Closed";
  assignee: string; updated: string; messages: SupportMessage[];
}

export interface PlatformSettingsState {
  siteName: string; supportEmail: string; registrationsOpen: boolean;
  requireEmailVerification: boolean; guestMode: boolean;
  lessonReviewRequired: boolean; maxActiveClaims: number;
  reviewSlaHours: number; employerVerification: boolean;
  jobPostingApproval: boolean; autoHideReported: boolean;
  reportThreshold: number; sessionTimeoutHours: number;
  require2faAdmins: boolean; maintenanceMode: boolean; maintenanceMessage: string;
}
