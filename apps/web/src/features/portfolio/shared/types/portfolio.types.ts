import type { SkillVerification } from "@aptiverse/types";

export type { SkillVerification };
export type PortfolioTemplateName = "Professional" | "Minimal" | "Technical";
export type PortfolioAccent = "Indigo" | "Purple" | "Cyan";

export interface PortfolioProfile {
  name: string; handle: string; headline: string; summary: string;
  location: string; focus: string[]; availability: string;
  currentFocus: string; preferredStack: string; memberSince: string;
  initials: string; links: { label: string; href: string }[];
  avatarUrl: string | null; coverUrl: string | null;
  contactEmail: string | null; allowContact: boolean;
}
export interface PortfolioProject {
  id: string; title: string; meta: string; badge: string; backed: boolean;
  status: string; evidenceId: string; tech: string[]; desc: string;
  repositoryUrl: string | null; demoUrl: string | null;
  verification: { level: number; label: string };
}
export interface PortfolioEvidence {
  id: string; title: string; kind: string; date: string;
  skills: string[]; revoked: boolean;
}
export interface PortfolioContribution {
  id: string; title: string; repo: string; status: string; review: string;
  verification: { level: number; label: string };
}
export interface PortfolioSkillGroup { group: string; skills: string[] }
export interface PortfolioSkill {
  name: string; category: string; claimedLevel: string;
  verification: SkillVerification;
}
export interface PortfolioExperience { role: string; when: string; body: string }
export interface PortfolioEducation { degree: string; when: string; subjects: string[] }
export interface PortfolioCertification { title: string; issuer: string; when: string }
export interface PortfolioData {
  profile: PortfolioProfile; about: string; focusTags: string[];
  projects: PortfolioProject[]; evidence: PortfolioEvidence[];
  contributions: PortfolioContribution[]; skillGroups: PortfolioSkillGroup[];
  skills: PortfolioSkill[];
  experience: PortfolioExperience[]; education: PortfolioEducation[];
  certifications: PortfolioCertification[];
  metrics: { value: string; label: string }[];
  resume: { fileName: string; updated: string; url: string } | null;
  connectTags: string[];
  template: PortfolioTemplateName;
  visibility: string; indexable: boolean; publishedAt: string | null;
  sections: { key: string; title: string; visible: boolean; position: number }[];
}
export type PortfolioSectionKey =
  | "about" | "projects" | "evidence" | "contributions"
  | "experience" | "education" | "certifications";
