// B10 reporting taxonomy + policy catalogue (versioned in code; decisions
// store policy refs, never free-text policy invention). A category is an
// allegation label, never proof of a violation.
export const REPORT_CATEGORIES = [
  "spam",
  "harassment",
  "threat",
  "fraud",
  "impersonation",
  "privacy",
  "copyright",
  "misleading_job",
  "inappropriate",
  "malicious",
  "educational",
  "security",
  "other",
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  spam: "Spam",
  harassment: "Harassment",
  threat: "Threats / safety",
  fraud: "Fraud / scam",
  impersonation: "Impersonation",
  privacy: "Privacy violation",
  copyright: "Copyright",
  misleading_job: "Misleading job listing",
  inappropriate: "Inappropriate content",
  malicious: "Malicious links / malware",
  educational: "Educational quality",
  security: "Security concern",
  other: "Other",
};

/** Default triage priority by category (human can change; never auto-enforces). */
export const CATEGORY_PRIORITY: Record<ReportCategory, string> = {
  threat: "critical",
  security: "high",
  fraud: "high",
  malicious: "high",
  harassment: "high",
  privacy: "high",
  impersonation: "normal",
  misleading_job: "normal",
  copyright: "normal",
  inappropriate: "normal",
  spam: "low",
  educational: "low",
  other: "normal",
};

export const TARGET_TYPES = [
  "user",
  "organization",
  "job",
  "portfolio",
  "resource",
  "project",
  "message",
  "learning_topic",
  "submission",
  // B12 community content (reports reuse the B10 queue/cases).
  "discussion_thread",
  "discussion_post",
  // B13 canonical research paper (metadata correction/restriction).
  "research_paper",
] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export interface PolicyRef {
  code: string;
  title: string;
  version: string;
  summary: string;
  categories: ReportCategory[];
}

export const POLICIES: PolicyRef[] = [
  { code: "POL-SPAM", title: "Spam and unsolicited promotion", version: "1.0", summary: "Bulk, repetitive or deceptive promotional content is prohibited.", categories: ["spam"] },
  { code: "POL-HARASS", title: "Harassment and abuse", version: "1.0", summary: "Targeted abuse, intimidation or sustained unwanted contact is prohibited.", categories: ["harassment", "threat"] },
  { code: "POL-FRAUD", title: "Fraud and deception", version: "1.0", summary: "Scams, fake offers, credential harvesting and deceptive claims are prohibited.", categories: ["fraud", "misleading_job", "impersonation"] },
  { code: "POL-PRIVACY", title: "Privacy", version: "1.0", summary: "Publishing another person's private information without consent is prohibited.", categories: ["privacy"] },
  { code: "POL-IP", title: "Intellectual property", version: "1.0", summary: "Content must respect copyright and attribution requirements.", categories: ["copyright"] },
  { code: "POL-CONTENT", title: "Inappropriate content", version: "1.0", summary: "Content unsuitable for a professional learning platform may be restricted.", categories: ["inappropriate", "educational"] },
  { code: "POL-SECURITY", title: "Platform security", version: "1.0", summary: "Malicious links, malware and attempts to compromise accounts or the platform are prohibited.", categories: ["malicious", "security"] },
  { code: "POL-GENERAL", title: "Community standards (general)", version: "1.0", summary: "Use the platform honestly and respectfully; enforcement is proportionate and appealable.", categories: ["other"] },
];

export function policiesFor(category: string): PolicyRef[] {
  return POLICIES.filter((p) => (p.categories as string[]).includes(category));
}
export function isPolicyCode(code: string): boolean {
  return POLICIES.some((p) => p.code === code);
}

export const DECISION_TYPES = [
  "NO_VIOLATION",
  "INSUFFICIENT_EVIDENCE",
  "WARNING",
  "RESTRICTION",
  "REMOVAL",
  "FEATURE_RESTRICTION",
  "TEMP_SUSPENSION",
  "PERMANENT_SUSPENSION",
  "ESCALATE",
] as const;
export type DecisionType = (typeof DECISION_TYPES)[number];

export const ENFORCEMENT_KINDS = [
  "WARNING",
  "RESTRICT_MESSAGING",
  "RESTRICT_CONTENT",
  "RESTRICT_PROFILE",
  "RESTRICT_JOB_POSTING",
  "SUSPEND_TEMP",
  "SUSPEND_PERMANENT",
  "CONTENT_REMOVAL",
  "CONTENT_RESTRICTION",
  "ORG_RESTRICTION",
] as const;
export type EnforcementKind = (typeof ENFORCEMENT_KINDS)[number];

export const CASE_STATUSES = [
  "OPEN", "ASSIGNED", "INVESTIGATING", "ESCALATED", "RESOLVED", "APPEALED", "CLOSED",
] as const;

/** Allowed case transitions (appeal is a separate record, not a status jump). */
export const CASE_TRANSITIONS: Record<string, string[]> = {
  OPEN: ["ASSIGNED", "INVESTIGATING", "ESCALATED", "RESOLVED", "CLOSED"],
  ASSIGNED: ["INVESTIGATING", "ESCALATED", "RESOLVED", "OPEN"],
  INVESTIGATING: ["ESCALATED", "RESOLVED", "ASSIGNED"],
  ESCALATED: ["INVESTIGATING", "RESOLVED"],
  RESOLVED: ["APPEALED", "CLOSED", "INVESTIGATING"],
  APPEALED: ["INVESTIGATING", "RESOLVED", "CLOSED"],
  CLOSED: ["INVESTIGATING"],
};
export function canTransitionCase(from: string, to: string): boolean {
  return (CASE_TRANSITIONS[from] ?? []).includes(to);
}
