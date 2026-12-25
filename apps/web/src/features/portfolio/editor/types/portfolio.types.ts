import type { SkillVerification } from "@aptiverse/types";

export type { SkillVerification };

export type PortfolioSectionName =
  | "Profile & Introduction" | "About Me" | "Technical Skills"
  | "Featured Projects" | "Engineering Evidence"
  | "Open-Source Contributions" | "Work Experience" | "Education"
  | "Certifications" | "Resume & Links" | "Contact";
export type PreviewDevice = "desktop" | "tablet" | "mobile";
export type PortfolioVisibility = "Public" | "Shared link only" | "Private";
export type PortfolioDrawerKey = "projects" | "evidence" | "appearance" | "visibility";
export type PortfolioDialogKey =
  | "skill" | "experience" | "education" | "cert" | "resume"
  | "publish" | "share" | "unpublish" | "edit-project";
export type PortfolioListKind = "experience" | "education" | "certs";

export interface EditorProfile {
  handle: string | null; displayName: string; headline: string;
  summary: string; about: string; location: string; availability: string;
  currentFocus: string; preferredStack: string; focusTags: string[];
  avatarMediaId: string | null; avatarUrl: string | null;
  coverMediaId: string | null; coverUrl: string | null;
  contactEmail: string | null; showContactEmail: boolean;
  allowContact: boolean; visibility: string; restricted: boolean;
  version: number;
}
export interface EditorPortfolio {
  id: string; status: "draft" | "published" | "unpublished";
  visibility: string; effectiveVisibility: string; template: string;
  accent: string; resumeMediaId: string | null; resumeVisibility: string;
  version: number; publishedVersion: number; publishedAt: string | null;
  unpublishedAt: string | null; draftDirty: boolean;
  publicUrl: string | null;
}
export interface EditorSection {
  id: string; key: string; title: string; visible: boolean; position: number;
}
export interface EditorSkill {
  id: string; name: string; category: string; claimedLevel: string;
  visibility: string; position: number; verification: SkillVerification;
}
export interface EditorProject {
  id: string; kind: string; projectEnrollmentId: string | null;
  title: string; summary: string; role: string; tech: string[];
  repositoryUrl: string | null; demoUrl: string | null; featured: boolean;
  visibility: string; position: number; status: string; badge: string;
  evidenceId: string | null;
  verification: { level: number; label: string };
}
export interface EditorContribution {
  id: string; kind: string; submissionId: string | null; title: string;
  repoLabel: string; url: string | null; statusLabel: string;
  status: string; evidenceId: string | null; visibility: string;
  position: number; verification: { level: number; label: string };
}
export interface EditorEvidence {
  id: string; evidenceId: string; title: string; skills: string[];
  criteriaPassed: number; criteriaTotal: number | null;
  evidenceVisibility: string; revoked: boolean; accepted: boolean;
  publiclyEligible: boolean; visibility: string; position: number;
  issuedAt: string;
}
export interface EditorRecord {
  id: string; position: number; visibility: string;
  [key: string]: unknown;
}
export interface EditorSocialLink {
  id: string; platform: string; label: string; url: string;
  verified: boolean; visibility: string; position: number;
}
export interface EditorAggregate {
  profile: EditorProfile;
  portfolio: EditorPortfolio;
  sections: EditorSection[];
  skills: EditorSkill[];
  derivedSkills: { name: string; normalizedName: string; verification: SkillVerification }[];
  projects: EditorProject[];
  contributions: EditorContribution[];
  evidence: EditorEvidence[];
  education: EditorRecord[];
  experience: EditorRecord[];
  certifications: EditorRecord[];
  socialLinks: EditorSocialLink[];
  aggregation: Record<string, unknown>;
  analytics: { last30Days: {
    views: number; uniqueVisitorsEstimate: number; projectClicks: number;
    evidenceClicks: number; contactClicks: number; shareClicks: number;
    resumeClicks: number;
  } };
  completeness: number;
}

export function visibilityLabel(value: string): PortfolioVisibility {
  if (value === "public") return "Public";
  if (value === "unlisted") return "Shared link only";
  return "Private";
}
export function visibilityValue(label: PortfolioVisibility): string {
  if (label === "Public") return "public";
  if (label === "Shared link only") return "unlisted";
  return "private";
}
