export type SectionId =
  | "account" | "password" | "sessions" | "activity" | "appearance" | "language"
  | "learning" | "career" | "privacy" | "notifications" | "messaging" | "blocked"
  | "connected" | "integrations" | "organizations" | "data" | "management";
export type DialogId =
  | "upload" | "changeEmail" | "addPhone" | "changePassword" | "twoFactor" | "recovery"
  | "revokeSession" | "disconnect" | "revokeIntegration" | "leaveWorkspace"
  | "reauth" | "unsaved" | "deletion" | null;
export interface NavItem { id: SectionId; label: string }
export interface NavGroup { label: string; items: NavItem[] }
export interface Profile {
  firstName: string; lastName: string; username: string; headline: string;
  location: string; timezone: string; bio: string;
}
export interface AccountSummary {
  status: string; memberSince: string; emailStatus: string; workspaces: string[];
  portfolioUsername: string; portfolioVisibility: string; publishedProjects: number;
  reviewBackedEvidence: number;
}
