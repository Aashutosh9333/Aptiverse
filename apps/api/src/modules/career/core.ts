// B15 career core: pure domain rules (no DB, no network).
// Orchestration layer over B01-B14 — skill provenance, gap
// classification, explainable readiness, roadmap generation, resume
// schema/analysis/ATS heuristics, job matching, deterministic summary
// + cover-letter templates, and PDF rendering (pdf-lib, MIT).
//
// Honesty rules enforced here:
// - Readiness label is "Career Preparation Readiness", never a hiring
//   probability / placement score / salary prediction.
// - Missing evidence is distinguished from missing ability.
// - Unverified skills are never described as verified.
// - ATS analysis is a heuristic, never a pass guarantee.
// - Templates never invent experience, years, or achievements.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { z } from "zod";

export const READINESS_LABEL = "Career Preparation Readiness";
export const READINESS_METHODOLOGY = "b15-readiness-v1";
export const GAP_METHODOLOGY = "b15-skill-gap-v1";
export const ATS_METHODOLOGY = "b15-ats-heuristic-v1";
export const QUALITY_METHODOLOGY = "b15-resume-quality-v1";

export const CAREER_STAGES = [
  "STUDENT", "FRESHER", "CAREER_SWITCHER", "JUNIOR", "MID_LEVEL",
  "SENIOR", "TECH_LEAD", "ENGINEERING_MANAGER",
] as const;
export const GOAL_STATUSES = [
  "DRAFT", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED", "ARCHIVED",
] as const;
export const PROVENANCE = [
  "SELF_REPORTED", "LEARNING_BACKED", "PROJECT_BACKED", "VERIFIED_EVIDENCE",
] as const;
export type Provenance = (typeof PROVENANCE)[number];
export const PROVENANCE_RANK: Record<Provenance, number> = {
  SELF_REPORTED: 1, LEARNING_BACKED: 2, PROJECT_BACKED: 3, VERIFIED_EVIDENCE: 4,
};
/** B04 three-level reconciliation: 1=self-reported, 2=learning-backed
 *  (project-backed is its B02 refinement), 3=verified evidence. */
export function b04Level(p: Provenance | null): 0 | 1 | 2 | 3 {
  if (!p) return 0;
  if (p === "SELF_REPORTED") return 1;
  if (p === "VERIFIED_EVIDENCE") return 3;
  return 2;
}

export const normalizeSkill = (s: string) =>
  s.trim().toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").replace(/\s+/g, " ").trim();
export const skillSlug = (s: string) =>
  normalizeSkill(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "skill";

// ---------- role catalogue seed (curated platform guidance) ----------
export interface RoleSeed {
  slug: string; title: string; description: string;
  responsibilities: string[]; tools: string[];
  interviewCategories: string[]; learningPathSlugs: string[];
  skills: [string, string, string, string][]; // name, category, level, importance
}
const R = (
  slug: string, title: string, description: string,
  skills: [string, string, string, string][],
  tools: string[], paths: string[] = ["javascript"],
): RoleSeed => ({
  slug, title, description, skills, tools, learningPathSlugs: paths,
  responsibilities: [
    `Design, build and maintain ${title.toLowerCase()} features end to end`,
    "Write tested, reviewed, documented code",
    "Collaborate with product, design and QA in an agile team",
  ],
  interviewCategories: ["Programming Fundamentals", "Data Structures & Algorithms", "Project Discussion", "Behavioral"],
});
const req = (n: string, c: string): [string, string, string, string] => [n, c, "intermediate", "required"];
const rec = (n: string, c: string): [string, string, string, string] => [n, c, "foundational", "recommended"];
export const ROLE_SEEDS: RoleSeed[] = [
  R("frontend-developer", "Frontend Developer", "Build accessible, responsive web interfaces.", [req("JavaScript", "Frontend"), req("HTML", "Frontend"), req("CSS", "Frontend"), req("React", "Frontend"), req("TypeScript", "Frontend"), rec("Testing", "Engineering"), rec("Git & GitHub", "Engineering")], ["VS Code", "Chrome DevTools", "Figma"]),
  R("backend-developer", "Backend Developer", "Build APIs, services and data layers.", [req("Node.js", "Backend"), req("Express.js", "Backend"), req("PostgreSQL", "Backend"), req("REST APIs", "Backend"), req("JavaScript", "Frontend"), rec("Docker & Deployment", "Engineering"), rec("Testing", "Engineering")], ["Postman", "Docker", "pgAdmin"], ["javascript", "full-stack-pern", "postgresql"]),
  R("full-stack-developer", "Full Stack Developer", "Own features across UI, API and database.", [req("JavaScript", "Frontend"), req("React", "Frontend"), req("Node.js", "Backend"), req("Express.js", "Backend"), req("PostgreSQL", "Backend"), req("TypeScript", "Frontend"), rec("Testing", "Engineering"), rec("System Design", "Interview")], ["VS Code", "Docker", "Postman"], ["javascript", "full-stack-pern"]),
  R("react-developer", "React Developer", "Specialise in React applications.", [req("React", "Frontend"), req("JavaScript", "Frontend"), req("TypeScript", "Frontend"), req("CSS", "Frontend"), rec("Testing", "Engineering")], ["React DevTools", "Vite"]),
  R("nodejs-developer", "Node.js Developer", "Build Node.js services and APIs.", [req("Node.js", "Backend"), req("JavaScript", "Frontend"), req("Express.js", "Backend"), req("REST APIs", "Backend"), req("PostgreSQL", "Backend")], ["npm", "Postman"], ["javascript", "full-stack-pern"]),
  R("typescript-developer", "TypeScript Developer", "Type-safe application development.", [req("TypeScript", "Frontend"), req("JavaScript", "Frontend"), req("Node.js", "Backend"), rec("React", "Frontend")], ["tsc", "ESLint"]),
  R("pern-stack-developer", "PERN Stack Developer", "PostgreSQL, Express, React, Node.", [req("PostgreSQL", "Backend"), req("Express.js", "Backend"), req("React", "Frontend"), req("Node.js", "Backend"), req("JavaScript", "Frontend")], ["Prisma", "Docker"], ["full-stack-pern", "postgresql"]),
  R("mern-stack-developer", "MERN Stack Developer", "MongoDB, Express, React, Node.", [req("MongoDB", "Backend"), req("Express.js", "Backend"), req("React", "Frontend"), req("Node.js", "Backend"), req("JavaScript", "Frontend")], ["Mongoose", "Postman"]),
  R("python-developer", "Python Developer", "Python services, automation and APIs.", [req("Python", "Backend"), req("REST APIs", "Backend"), req("SQL", "Backend"), rec("Testing", "Engineering")], ["pip", "pytest"]),
  R("java-developer", "Java Developer", "Java backend and enterprise services.", [req("Java", "Backend"), req("SQL", "Backend"), req("REST APIs", "Backend"), rec("System Design", "Interview")], ["Maven", "IntelliJ"]),
  R("mobile-app-developer", "Mobile App Developer", "Cross-platform mobile applications.", [req("React Native", "Mobile"), req("JavaScript", "Frontend"), req("TypeScript", "Frontend"), rec("REST APIs", "Backend")], ["Expo", "Android Studio"]),
  R("devops-engineer", "DevOps Engineer", "CI/CD, infrastructure and reliability.", [req("Linux", "DevOps"), req("Docker & Deployment", "Engineering"), req("CI/CD", "DevOps"), req("Git & GitHub", "Engineering"), rec("Cloud Fundamentals", "DevOps")], ["Docker", "GitHub Actions", "Terraform"]),
  R("cloud-engineer", "Cloud Engineer", "Cloud infrastructure and services.", [req("Cloud Fundamentals", "DevOps"), req("Linux", "DevOps"), req("Networking", "Computer Science"), rec("Docker & Deployment", "Engineering")], ["AWS Console", "Terraform"]),
  R("data-analyst", "Data Analyst", "Analyse data and build reports.", [req("SQL", "Data"), req("Python", "Backend"), req("Data Visualisation", "Data"), rec("Statistics", "Data")], ["Excel", "Tableau", "Jupyter"]),
  R("data-engineer", "Data Engineer", "Data pipelines and warehousing.", [req("Python", "Backend"), req("SQL", "Data"), req("Data Pipelines", "Data"), rec("Cloud Fundamentals", "DevOps")], ["Airflow", "dbt", "Spark"]),
  R("machine-learning-engineer", "Machine Learning Engineer", "ML models in production.", [req("Python", "Backend"), req("Machine Learning", "AI"), req("Statistics", "Data"), rec("SQL", "Data")], ["PyTorch", "scikit-learn", "Jupyter"]),
  R("ai-engineer", "AI Engineer", "LLM applications and AI features.", [req("Python", "Backend"), req("Machine Learning", "AI"), req("REST APIs", "Backend"), rec("TypeScript", "Frontend")], ["OpenAI API", "LangChain", "Vector DBs"]),
  R("cybersecurity-analyst", "Cybersecurity Analyst", "Security monitoring and response.", [req("Networking", "Computer Science"), req("Linux", "DevOps"), req("Security Fundamentals", "Security"), rec("Python", "Backend")], ["Wireshark", "SIEM", "Nmap"]),
  R("qa-automation-engineer", "QA Automation Engineer", "Automated testing and quality.", [req("Testing", "Engineering"), req("JavaScript", "Frontend"), req("Test Automation", "Engineering"), rec("CI/CD", "DevOps")], ["Playwright", "Vitest", "Postman"]),
  R("database-engineer", "Database Engineer", "Database design, performance, reliability.", [req("PostgreSQL", "Backend"), req("SQL", "Data"), req("Database Design", "Backend"), rec("System Design", "Interview")], ["pgAdmin", "EXPLAIN ANALYZE"], ["postgresql"]),
  R("software-engineer", "Software Engineer", "Generalist product engineering.", [req("JavaScript", "Frontend"), req("Data Structures & Algorithms", "Interview"), req("Git & GitHub", "Engineering"), req("Testing", "Engineering"), rec("System Design", "Interview")], ["VS Code", "Git"]),
  R("systems-engineer", "Systems Engineer", "Systems, infrastructure and operations.", [req("Linux", "DevOps"), req("Networking", "Computer Science"), req("Operating Systems", "Computer Science"), rec("Cloud Fundamentals", "DevOps")], ["Shell", "Monitoring tools"]),
];

export const TEMPLATE_SEEDS = [
  { slug: "classic-professional", name: "Classic Professional", description: "Traditional single-column layout with standard headings.", columns: 1, atsFriendly: true },
  { slug: "modern-developer", name: "Modern Developer", description: "Clean developer-focused layout, still selectable text.", columns: 1, atsFriendly: true },
  { slug: "minimal-ats", name: "Minimal ATS-Friendly", description: "Simplest single-column structure for maximum text extractability. Heuristic-friendly, not a guarantee.", columns: 1, atsFriendly: true },
  { slug: "graduate-fresher", name: "Graduate and Fresher", description: "Education and projects first for early-career candidates.", columns: 1, atsFriendly: true },
  { slug: "academic-research", name: "Academic and Research", description: "Research, publications and education emphasis.", columns: 1, atsFriendly: true },
  { slug: "experienced-engineer", name: "Experienced Engineer", description: "Experience-led layout for senior candidates.", columns: 1, atsFriendly: true },
];

export const INTERVIEW_CATEGORIES = [
  "Programming Fundamentals", "Data Structures & Algorithms",
  "Language Concepts", "Framework Concepts", "Database Fundamentals",
  "API Development", "System Design", "Operating Systems",
  "Computer Networking", "Project Discussion", "Behavioral", "HR Interview",
] as const;

// ---------- skill aggregation / gaps ----------
export interface SkillSignal {
  skillName: string;
  provenance: Provenance;
  source: string;
}
export interface AggregatedSkill {
  skillName: string;
  normalized: string;
  provenance: Provenance;
  b04Level: 1 | 2 | 3;
  sources: string[];
}
export function aggregateSkills(signals: SkillSignal[]): AggregatedSkill[] {
  const map = new Map<string, AggregatedSkill>();
  for (const s of signals) {
    const normalized = normalizeSkill(s.skillName);
    if (!normalized) continue;
    const cur = map.get(normalized);
    if (!cur) {
      map.set(normalized, {
        skillName: s.skillName, normalized, provenance: s.provenance,
        b04Level: b04Level(s.provenance) as 1 | 2 | 3, sources: [s.source],
      });
    } else {
      if (PROVENANCE_RANK[s.provenance] > PROVENANCE_RANK[cur.provenance]) {
        cur.provenance = s.provenance;
        cur.b04Level = b04Level(s.provenance) as 1 | 2 | 3;
      }
      if (!cur.sources.includes(s.source)) cur.sources.push(s.source);
    }
  }
  return [...map.values()].sort((a, b) => a.skillName.localeCompare(b.skillName));
}

export type GapClass = "SATISFIED" | "PARTIALLY_SUPPORTED" | "MISSING" | "INSUFFICIENT_EVIDENCE";
export interface RoleRequirement {
  skillName: string; category: string; level: string;
  importance: string; weight: number;
}
export interface GapItem extends RoleRequirement {
  classification: GapClass;
  provenance: Provenance | null;
  b04Level: 0 | 1 | 2 | 3;
  evidence: string[];
  nextAction: string;
  explanation: string;
}
export function classifyGaps(
  requirements: RoleRequirement[],
  aggregated: AggregatedSkill[],
): GapItem[] {
  const byNorm = new Map(aggregated.map((a) => [a.normalized, a]));
  return requirements.map((r) => {
    const hit = byNorm.get(normalizeSkill(r.skillName));
    if (!hit) {
      return {
        ...r, classification: "MISSING" as GapClass, provenance: null, b04Level: 0,
        evidence: [],
        nextAction: `Learn ${r.skillName} via a published learning path, then build a project using it.`,
        explanation: "No record of this skill exists yet. Missing evidence is not proof of missing ability.",
      };
    }
    if (hit.provenance === "VERIFIED_EVIDENCE" || hit.provenance === "PROJECT_BACKED") {
      return {
        ...r, classification: "SATISFIED" as GapClass, provenance: hit.provenance,
        b04Level: hit.b04Level, evidence: hit.sources,
        nextAction: "Keep evidence current; add it to your resume and portfolio.",
        explanation: hit.provenance === "VERIFIED_EVIDENCE"
          ? "Formally reviewed evidence exists (B03)."
          : "Completed project work demonstrates this skill (B02).",
      };
    }
    if (hit.provenance === "LEARNING_BACKED") {
      return {
        ...r, classification: "PARTIALLY_SUPPORTED" as GapClass, provenance: hit.provenance,
        b04Level: hit.b04Level, evidence: hit.sources,
        nextAction: `Build a project using ${r.skillName} to move from learning-backed to project-backed.`,
        explanation: "Learning activity exists; course completion alone does not establish professional proficiency.",
      };
    }
    return {
      ...r, classification: "INSUFFICIENT_EVIDENCE" as GapClass, provenance: hit.provenance,
      b04Level: hit.b04Level, evidence: hit.sources,
      nextAction: `Add learning or project evidence for ${r.skillName}; a self-reported claim alone is not verification.`,
      explanation: "Self-reported only (B04 level 1). Not a verified skill.",
    };
  });
}

// ---------- readiness ----------
export interface ReadinessInput {
  skillCoverage: number | null;      // 0..1 weighted satisfied+partial
  learningCompletion: number | null; // 0..1
  projects: number | null;
  verifiedEvidence: number | null;
  resumePreparation: number | null;
  interviewPreparation: number | null; // null = B16 unavailable
}
export const READINESS_WEIGHTS = {
  skillCoverage: 35, learningCompletion: 15, projects: 20,
  verifiedEvidence: 10, resumePreparation: 10, interviewPreparation: 10,
} as const;
const READINESS_LABELS: Record<keyof typeof READINESS_WEIGHTS, string> = {
  skillCoverage: "Required skill coverage",
  learningCompletion: "Learning completion",
  projects: "Relevant project experience",
  verifiedEvidence: "Verified evidence coverage",
  resumePreparation: "Resume preparation",
  interviewPreparation: "Interview preparation",
};
export function computeReadiness(input: ReadinessInput) {
  const components = (Object.keys(READINESS_WEIGHTS) as (keyof typeof READINESS_WEIGHTS)[]).map((key) => {
    const raw = input[key];
    const available = raw !== null && Number.isFinite(raw);
    const score = available ? Math.max(0, Math.min(1, raw)) : null;
    return {
      key, label: READINESS_LABELS[key], weight: READINESS_WEIGHTS[key],
      score: score === null ? null : Math.round(score * 100),
      available,
      explanation: available
        ? `${READINESS_LABELS[key]} contributes up to ${READINESS_WEIGHTS[key]} of 100 points.`
        : key === "interviewPreparation"
          ? "Interview practice data is unavailable until B16; this component is excluded and weights are renormalised over available components."
          : "No data yet for this component; excluded and weights renormalised.",
    };
  });
  const avail = components.filter((c) => c.available);
  const weightSum = avail.reduce((a, c) => a + c.weight, 0);
  const score = weightSum === 0 ? 0
    : Math.round(avail.reduce((a, c) => a + (c.score ?? 0) * c.weight, 0) / weightSum);
  return {
    label: READINESS_LABEL,
    methodologyVersion: READINESS_METHODOLOGY,
    score,
    components,
    dataCoverage: Math.round((weightSum / 100) * 100) / 100,
    disclaimer:
      "Career Preparation Readiness measures preparation completeness from your AptiVerse records. It is not a hiring probability, placement guarantee, or salary prediction.",
  };
}

// ---------- roadmap ----------
export const ROADMAP_PHASES = [
  { key: "foundation", title: "Foundation preparation" },
  { key: "core", title: "Core technical skills" },
  { key: "advanced", title: "Advanced technical skills" },
  { key: "projects", title: "Practical projects" },
  { key: "profile", title: "Professional profile preparation" },
  { key: "interview", title: "Interview preparation" },
  { key: "application", title: "Job application preparation" },
] as const;
export interface RoadmapItemSeed {
  phase: string; kind: string; title: string; detail: string;
  skillName: string | null; resourceRef: string | null; estimateHours: number;
}
export function generateRoadmapItems(
  gaps: GapItem[],
  roleTitle: string,
): RoadmapItemSeed[] {
  const items: RoadmapItemSeed[] = [];
  const missing = gaps.filter((g) => g.classification === "MISSING" || g.classification === "INSUFFICIENT_EVIDENCE");
  const partial = gaps.filter((g) => g.classification === "PARTIALLY_SUPPORTED");
  for (const g of missing.filter((x) => x.importance === "required")) {
    items.push({
      phase: "core", kind: "learning", skillName: g.skillName, resourceRef: null,
      title: `Learn ${g.skillName}`,
      detail: `Required for ${roleTitle}. Use a published AptiVerse learning path (B09 curriculum).`,
      estimateHours: 12,
    });
  }
  for (const g of partial) {
    items.push({
      phase: "projects", kind: "project", skillName: g.skillName, resourceRef: null,
      title: `Build a project using ${g.skillName}`,
      detail: "Move from learning-backed to project-backed evidence (B02 projects).",
      estimateHours: 10,
    });
  }
  for (const g of missing.filter((x) => x.importance !== "required")) {
    items.push({
      phase: "advanced", kind: "learning", skillName: g.skillName, resourceRef: null,
      title: `Explore ${g.skillName}`,
      detail: `Recommended for ${roleTitle}; schedule after core skills.`,
      estimateHours: 6,
    });
  }
  items.push(
    { phase: "foundation", kind: "learning", skillName: null, resourceRef: null, title: "Confirm programming fundamentals", detail: "Variables, functions, data structures and Git workflow.", estimateHours: 8 },
    { phase: "projects", kind: "project", skillName: null, resourceRef: null, title: "Complete one reviewed project", detail: "Submit for formal review to earn verified evidence (B03).", estimateHours: 20 },
    { phase: "profile", kind: "profile", skillName: null, resourceRef: null, title: "Publish portfolio and resume", detail: "Import verified records into your resume; publish your B04 portfolio.", estimateHours: 4 },
    { phase: "interview", kind: "interview", skillName: null, resourceRef: null, title: "Interview preparation checklist", detail: "DSA, project discussion and behavioral STAR practice. Real sessions arrive with B16.", estimateHours: 15 },
    { phase: "application", kind: "application", skillName: null, resourceRef: null, title: "Tailor resume and apply", detail: "Match against published jobs (B05); never auto-submitted.", estimateHours: 5 },
  );
  const order = new Map(ROADMAP_PHASES.map((p, i) => [p.key, i]));
  return items.sort((a, b) => (order.get(a.phase as never) ?? 9) - (order.get(b.phase as never) ?? 9));
}

// ---------- resume document schema ----------
const entrySchema = z.object({
  id: z.string().max(64).default(""),
  heading: z.string().max(300).default(""),
  subheading: z.string().max(300).default(""),
  location: z.string().max(200).default(""),
  start: z.string().max(40).default(""),
  end: z.string().max(40).default(""),
  bullets: z.array(z.string().max(1000)).max(30).default([]),
  url: z.string().max(500).default(""),
  sourceRef: z.string().max(200).optional(),
  verified: z.boolean().optional(),
});
export const resumeContentSchema = z.object({
  personal: z.object({
    name: z.string().max(200).default(""),
    title: z.string().max(200).default(""),
    email: z.string().max(200).default(""),
    phone: z.string().max(60).default(""),
    location: z.string().max(200).default(""),
    links: z.array(z.string().max(500)).max(10).default([]),
  }).default({ name: "", title: "", email: "", phone: "", location: "", links: [] }),
  summary: z.string().max(3000).default(""),
  skills: z.array(z.string().max(120)).max(80).default([]),
  sections: z.array(z.object({
    key: z.string().max(60),
    title: z.string().max(120),
    visible: z.boolean().default(true),
    entries: z.array(entrySchema).max(40).default([]),
  })).max(20).default([]),
});
export type ResumeContent = z.infer<typeof resumeContentSchema>;
export const emptyResumeContent = (name = "", email = ""): ResumeContent => ({
  personal: { name, title: "", email, phone: "", location: "", links: [] },
  summary: "", skills: [],
  sections: [
    { key: "experience", title: "Work Experience", visible: true, entries: [] },
    { key: "projects", title: "Projects", visible: true, entries: [] },
    { key: "education", title: "Education", visible: true, entries: [] },
    { key: "certifications", title: "Certifications", visible: true, entries: [] },
  ],
});
export const coverLetterSchema = z.object({
  greeting: z.string().max(300).default("Dear Hiring Manager,"),
  introduction: z.string().max(4000).default(""),
  body: z.string().max(8000).default(""),
  closing: z.string().max(2000).default(""),
  signOff: z.string().max(300).default("Sincerely,"),
  name: z.string().max(200).default(""),
});
export type CoverLetterContent = z.infer<typeof coverLetterSchema>;

// ---------- resume quality + ATS heuristics ----------
export interface Finding { severity: "ERROR" | "WARNING" | "SUGGESTION"; code: string; message: string }
const STANDARD_HEADINGS = ["experience", "education", "skills", "projects", "summary", "certifications", "achievements", "research", "publications", "contributions"];
export function resumeText(c: ResumeContent): string {
  const lines = [c.personal.name, c.personal.title, c.personal.email, c.personal.phone,
    c.personal.location, ...c.personal.links, c.summary, c.skills.join(", ")];
  for (const s of c.sections.filter((x) => x.visible)) {
    lines.push(s.title);
    for (const e of s.entries) lines.push(e.heading, e.subheading, e.location, e.start, e.end, ...e.bullets, e.url);
  }
  return lines.filter(Boolean).join("\n");
}
export function analyzeResumeQuality(c: ResumeContent): Finding[] {
  const f: Finding[] = [];
  const add = (severity: Finding["severity"], code: string, message: string) => f.push({ severity, code, message });
  if (!c.personal.name.trim()) add("ERROR", "MISSING_NAME", "Add your full name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.personal.email.trim()))
    add("ERROR", "MISSING_CONTACT", "Add a valid contact email.");
  if (c.summary.trim().length < 40)
    add("WARNING", "SHORT_SUMMARY", "Professional summary is missing or very short (under 40 characters).");
  if (c.skills.length === 0) add("WARNING", "NO_SKILLS", "No technical skills listed.");
  const seen = new Set<string>();
  for (const s of c.skills) {
    const n = normalizeSkill(s);
    if (seen.has(n)) add("WARNING", "DUPLICATE_SKILL", `Duplicate skill: ${s}.`);
    seen.add(n);
  }
  for (const link of c.personal.links) {
    if (link && !/^https?:\/\/[^\s]+$/.test(link.trim()) && !/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(link.trim()))
      add("WARNING", "INVALID_URL", `Link may be invalid: ${link}.`);
  }
  const text = resumeText(c);
  if (/\b(TODO|Lorem ipsum|XXX|placeholder)\b/i.test(text))
    add("ERROR", "PLACEHOLDER", "Unresolved placeholder text found.");
  if (text.length > 12000)
    add("SUGGESTION", "LONG_CONTENT", "Resume is very long; consider trimming to the most relevant content.");
  for (const s of c.sections.filter((x) => x.visible)) {
    if (s.entries.length === 0)
      add("SUGGESTION", "EMPTY_SECTION", `Section "${s.title}" is empty; add entries or hide it.`);
    for (const e of s.entries) {
      if (e.start && e.end && e.end.toLowerCase() !== "present" && e.end < e.start)
        add("WARNING", "DATE_RANGE", `Entry "${e.heading}" has an end date before its start date.`);
      if (s.key === "projects" && e.bullets.join(" ").length < 30)
        add("SUGGESTION", "THIN_PROJECT", `Project "${e.heading || "(untitled)"}" needs a clearer description of what you built.`);
      if (e.verified === false && /verified/i.test(e.bullets.join(" ")))
        add("ERROR", "UNSUPPORTED_CLAIM", `Entry "${e.heading}" claims verification that its source record does not support.`);
    }
  }
  const headings = c.sections.filter((s) => s.visible).map((s) => s.title.toLowerCase());
  if (!headings.some((h) => STANDARD_HEADINGS.some((sh) => h.includes(sh))))
    add("WARNING", "NONSTANDARD_HEADINGS", "Use conventional section headings (Experience, Education, Skills, Projects).");
  return f;
}
export function analyzeAts(c: ResumeContent, templateSlug: string, jobKeywords: string[] = []) {
  const findings: Finding[] = [];
  const text = resumeText(c).toLowerCase();
  let score = 100;
  const deduct = (pts: number, code: string, message: string) => {
    score -= pts;
    findings.push({ severity: pts >= 15 ? "ERROR" : "WARNING", code, message });
  };
  if (!c.personal.email.includes("@")) deduct(20, "ATS_CONTACT", "Contact email missing or not extractable as text.");
  if (!c.personal.name.trim()) deduct(20, "ATS_NAME", "Name missing from the document text layer.");
  const headings = c.sections.filter((s) => s.visible).map((s) => s.title.toLowerCase());
  const standard = headings.filter((h) => STANDARD_HEADINGS.some((sh) => h.includes(sh))).length;
  if (standard === 0) deduct(15, "ATS_HEADINGS", "No standard section headings detected.");
  if (c.skills.length === 0) deduct(10, "ATS_SKILLS", "No skills section content for keyword matching.");
  if (templateSlug !== "minimal-ats" && templateSlug !== "classic-professional")
    findings.push({ severity: "SUGGESTION", code: "ATS_LAYOUT", message: "Single-column templates (Minimal ATS-Friendly, Classic Professional) usually extract most reliably." });
  const matched = jobKeywords.filter((k) => text.includes(k.toLowerCase()));
  const missing = jobKeywords.filter((k) => !text.includes(k.toLowerCase()));
  if (jobKeywords.length > 0 && matched.length / jobKeywords.length < 0.5)
    deduct(10, "ATS_KEYWORDS", "Less than half of the target job keywords appear in the resume. Add only keywords you can truthfully support — never keyword-stuff.");
  return {
    methodologyVersion: ATS_METHODOLOGY,
    score: Math.max(0, score),
    heuristic: true,
    disclaimer:
      "Heuristic ATS-readability assessment only. AptiVerse has no access to proprietary ATS algorithms and cannot guarantee any resume will pass every ATS.",
    findings,
    keywordCoverage: jobKeywords.length
      ? { matched, missing, ratio: Math.round((matched.length / jobKeywords.length) * 100) / 100 }
      : null,
  };
}

// ---------- job matching (candidate-facing, explainable) ----------
export interface JobMatchInput {
  requiredSkills: string[]; preferredSkills: string[];
  experienceMinYears: number; employmentType: string;
  workplaceType: string; location: string;
}
export interface JobMatchPrefs {
  employmentTypes: string[]; workModes: string[]; locations: string[];
  experienceYears: number | null;
}
export function matchJob(
  job: JobMatchInput,
  aggregated: AggregatedSkill[],
  prefs: JobMatchPrefs,
) {
  const have = new Map(aggregated.map((a) => [a.normalized, a]));
  const matching: string[] = [];
  const missing: string[] = [];
  for (const s of job.requiredSkills) {
    (have.has(normalizeSkill(s)) ? matching : missing).push(s);
  }
  const preferredMatched = job.preferredSkills.filter((s) => have.has(normalizeSkill(s)));
  const skillRatio = job.requiredSkills.length
    ? matching.length / job.requiredSkills.length : 1;
  let score = skillRatio * 70;
  const reasons: string[] = [
    `${matching.length}/${job.requiredSkills.length || 0} required skills present in your profile`,
  ];
  if (preferredMatched.length) {
    score += Math.min(10, preferredMatched.length * 3);
    reasons.push(`Preferred skills matched: ${preferredMatched.join(", ")}`);
  }
  if (prefs.workModes.length && prefs.workModes.some((m) => m.toLowerCase() === job.workplaceType.toLowerCase())) {
    score += 8; reasons.push(`Work mode matches your preference (${job.workplaceType})`);
  }
  if (prefs.employmentTypes.length && prefs.employmentTypes.some((t) => t.toLowerCase() === job.employmentType.toLowerCase())) {
    score += 6; reasons.push(`Employment type matches (${job.employmentType})`);
  }
  if (prefs.locations.length && job.location && prefs.locations.some((l) => job.location.toLowerCase().includes(l.toLowerCase()))) {
    score += 6; reasons.push(`Location matches your preference (${job.location})`);
  }
  if (prefs.experienceYears !== null && prefs.experienceYears < job.experienceMinYears) {
    score -= 10;
    reasons.push(`Job asks for ${job.experienceMinYears}+ years; your stated experience is lower`);
  }
  return {
    matchScore: Math.max(0, Math.min(100, Math.round(score))),
    matching, missing,
    explanation: reasons.join(". ") + ". Relevance ranking only — not a hiring probability and never used to auto-reject anyone.",
  };
}

// ---------- deterministic templates (no fabricated claims) ----------
export function summaryTemplate(kind: string, facts: {
  name?: string; roleTitle?: string; skills?: string[]; projectCount?: number;
}): string {
  const skills = (facts.skills ?? []).slice(0, 5).join(", ");
  const role = facts.roleTitle ?? "software developer";
  const projects = facts.projectCount
    ? ` Completed ${facts.projectCount} documented project${facts.projectCount === 1 ? "" : "s"} on AptiVerse.`
    : "";
  const base = skills ? `Skilled in ${skills}.` : "Building documented, review-backed engineering work.";
  switch (kind) {
    case "student":
      return `Student preparing for a ${role} role. ${base}${projects} Focused on fundamentals, projects and verified evidence.`;
    case "career-switcher":
      return `Career switcher transitioning into ${role} work. ${base}${projects} Brings structured problem-solving from prior experience — edit this to describe yours truthfully.`;
    case "experienced":
      return `${role} with documented project experience. ${base}${projects} Edit to add only experience you can support with records.`;
    case "role-specific":
      return `Aspiring ${role}. ${base}${projects} Preparing through structured learning, projects and formal review.`;
    default:
      return `Fresher ${role}. ${base}${projects} Focused on clean code, testing and documented engineering work.`;
  }
}
export function coverLetterTemplate(facts: {
  name?: string; position?: string; company?: string; skills?: string[];
}): CoverLetterContent {
  const position = facts.position || "the open position";
  const company = facts.company || "your organisation";
  const skills = (facts.skills ?? []).slice(0, 4).join(", ");
  return {
    greeting: "Dear Hiring Manager,",
    introduction: `I am writing to apply for ${position} at ${company}.`,
    body: skills
      ? `My preparation includes documented work with ${skills}. My AptiVerse portfolio links each claim to learning, project or formally reviewed evidence, which I am happy to walk through. [Edit: add one specific, truthful example relevant to this role.]`
      : "My AptiVerse portfolio links each claim to learning, project or formally reviewed evidence. [Edit: add one specific, truthful example relevant to this role.]",
    closing: "Thank you for your time and consideration. I would welcome the opportunity to discuss how my documented work fits this role.",
    signOff: "Sincerely,",
    name: facts.name ?? "",
  };
}

// ---------- document rendering ----------
export function resumeToText(c: ResumeContent): string {
  const out: string[] = [];
  out.push(c.personal.name || "Resume");
  if (c.personal.title) out.push(c.personal.title);
  const contact = [c.personal.email, c.personal.phone, c.personal.location, ...c.personal.links]
    .filter(Boolean).join(" | ");
  if (contact) out.push(contact);
  if (c.summary) out.push("", "PROFESSIONAL SUMMARY", c.summary);
  if (c.skills.length) out.push("", "TECHNICAL SKILLS", c.skills.join(", "));
  for (const s of c.sections.filter((x) => x.visible && x.entries.length)) {
    out.push("", s.title.toUpperCase());
    for (const e of s.entries) {
      const head = [e.heading, e.subheading].filter(Boolean).join(" — ");
      const when = [e.start, e.end].filter(Boolean).join(" – ");
      out.push([head, e.location, when].filter(Boolean).join(" | "));
      for (const b of e.bullets) out.push(`- ${b}`);
      if (e.url) out.push(e.url);
    }
  }
  return out.join("\n") + "\n";
}
export function coverLetterToText(c: CoverLetterContent, company = "", position = ""): string {
  return [
    position ? `Re: ${position}${company ? ` at ${company}` : ""}` : "",
    c.greeting, "", c.introduction, "", c.body, "", c.closing, "", c.signOff, c.name,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n") + "\n";
}

/** pdf-lib standard fonts are WinAnsi; map common punctuation and
 *  replace unsupported glyphs rather than failing the export. The
 *  limitation is documented (docs/backend/B15/pdf-export-engine.md). */
export function pdfSafe(s: string): string {
  return s
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-").replace(/…/g, "...")
    .replace(/₹/g, "Rs. ").replace(/•/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}
interface PdfLine { text: string; size: number; bold: boolean; gapBefore: number }
function wrap(text: string, font: { widthOfTextAtSize(t: string, s: number): number }, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) > maxWidth && cur) {
      lines.push(cur); cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}
export async function renderPdf(
  title: string,
  blocks: { heading?: string; lines: string[] }[],
  pageSize: "A4" | "LETTER" = "A4",
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(title) || "Document");
  doc.setProducer("AptiVerse B15 document renderer (pdf-lib)");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = pageSize === "LETTER" ? [612, 792] : [595.28, 841.89];
  const margin = 48;
  const maxWidth = pw - margin * 2;
  const lines: PdfLine[] = [];
  blocks.forEach((b, bi) => {
    if (b.heading) {
      lines.push({
        text: pdfSafe(b.heading), size: bi === 0 ? 18 : 12, bold: true,
        gapBefore: bi === 0 ? 0 : 14,
      });
    }
    for (const raw of b.lines) {
      const isBullet = raw.startsWith("- ");
      const wrapped = wrap(isBullet ? raw.slice(2) : raw, regular, 10.5, maxWidth - (isBullet ? 14 : 0));
      wrapped.forEach((w, i) => lines.push({
        text: isBullet && i === 0 ? `- ${w}` : w, size: 10.5, bold: false, gapBefore: 2,
      }));
    }
  });
  let page = doc.addPage([pw, ph]);
  let y = ph - margin;
  for (const line of lines) {
    const need = line.size + 4 + line.gapBefore;
    if (y - need < margin) { page = doc.addPage([pw, ph]); y = ph - margin; }
    y -= line.gapBefore;
    page.drawText(line.text, {
      x: margin, y: y - line.size, size: line.size,
      font: line.bold ? bold : regular, color: rgb(0.09, 0.1, 0.14),
    });
    y -= line.size + 4;
  }
  return doc.save();
}
export function resumePdfBlocks(c: ResumeContent) {
  const blocks: { heading?: string; lines: string[] }[] = [{
    heading: c.personal.name || "Resume",
    lines: [
      c.personal.title,
      [c.personal.email, c.personal.phone, c.personal.location, ...c.personal.links]
        .filter(Boolean).join(" | "),
    ].filter(Boolean),
  }];
  if (c.summary) blocks.push({ heading: "Professional Summary", lines: [c.summary] });
  if (c.skills.length) blocks.push({ heading: "Technical Skills", lines: [c.skills.join(", ")] });
  for (const s of c.sections.filter((x) => x.visible && x.entries.length)) {
    const lines: string[] = [];
    for (const e of s.entries) {
      const head = [e.heading, e.subheading].filter(Boolean).join(" - ");
      const when = [e.start, e.end].filter(Boolean).join(" - ");
      lines.push([head, e.location, when].filter(Boolean).join(" | "));
      for (const b of e.bullets) lines.push(`- ${b}`);
      if (e.url) lines.push(e.url);
    }
    blocks.push({ heading: s.title, lines });
  }
  return blocks;
}
