// B14 seed reference data: two fictional demo institutions with staff,
// students, cohorts, curriculum, assignments, grades, attendance,
// announcements, events and one completion record. People are
// fictional non-login accounts (@aptiverse.local, no credential),
// organizations are labelled isDemo, and verification is left
// UNVERIFIED — fictional institutions never claim a verified badge.
// Seed writes are upserts on stable ids (idempotent, B12 pattern).

export const SEED_INSTITUTIONS = [
  {
    key: "northbridge",
    slug: "seed-northbridge-institute",
    name: "Northbridge Institute of Technology (Demo)",
    displayName: "Northbridge Institute of Technology",
    institutionType: "COLLEGE",
    description:
      "Fictional demo institution seeded for B14 academic operations. Not a real institution.",
    location: "Demo City",
    academicTimezone: "Asia/Kolkata",
    capabilities: ["EDUCATIONAL_INSTITUTION"],
  },
  {
    key: "skillspring",
    slug: "seed-skillspring-training",
    name: "SkillSpring Training (Demo)",
    displayName: "SkillSpring Training",
    institutionType: "TRAINING_PROVIDER",
    description:
      "Fictional demo training provider seeded for B14. Not a real organization.",
    location: "Demo City",
    academicTimezone: "Asia/Kolkata",
    capabilities: ["TRAINING_PROVIDER"],
  },
] as const;

export interface SeedInstitutionUser {
  key: string;
  name: string;
  institution: "northbridge" | "skillspring";
  role: string;
}

export const SEED_INSTITUTION_USERS: SeedInstitutionUser[] = [
  { key: "nb-owner", name: "Demo Owner (Northbridge)", institution: "northbridge", role: "INSTITUTION_OWNER" },
  { key: "nb-admin", name: "Demo Admin (Northbridge)", institution: "northbridge", role: "INSTITUTION_ADMIN" },
  { key: "nb-director", name: "Demo Academic Director", institution: "northbridge", role: "ACADEMIC_DIRECTOR" },
  { key: "nb-dept-head", name: "Demo Department Head", institution: "northbridge", role: "DEPARTMENT_HEAD" },
  { key: "nb-coordinator", name: "Demo Program Coordinator", institution: "northbridge", role: "PROGRAM_COORDINATOR" },
  { key: "nb-instructor", name: "Demo Instructor", institution: "northbridge", role: "INSTRUCTOR" },
  { key: "nb-ta", name: "Demo Teaching Assistant", institution: "northbridge", role: "TEACHING_ASSISTANT" },
  { key: "nb-mentor", name: "Demo Mentor", institution: "northbridge", role: "MENTOR" },
  { key: "nb-research", name: "Demo Research Coordinator", institution: "northbridge", role: "RESEARCH_COORDINATOR" },
  { key: "nb-observer", name: "Demo Observer", institution: "northbridge", role: "OBSERVER" },
  { key: "nb-student-1", name: "Demo Student One", institution: "northbridge", role: "STUDENT" },
  { key: "nb-student-2", name: "Demo Student Two", institution: "northbridge", role: "STUDENT" },
  { key: "nb-student-3", name: "Demo Student Three", institution: "northbridge", role: "STUDENT" },
  { key: "nb-student-4", name: "Demo Student Four", institution: "northbridge", role: "STUDENT" },
  { key: "nb-student-5", name: "Demo Student Five", institution: "northbridge", role: "STUDENT" },
  { key: "nb-student-6", name: "Demo Student Six", institution: "northbridge", role: "STUDENT" },
  { key: "ss-owner", name: "Demo Owner (SkillSpring)", institution: "skillspring", role: "INSTITUTION_OWNER" },
  { key: "ss-instructor", name: "Demo Instructor (SkillSpring)", institution: "skillspring", role: "INSTRUCTOR" },
  { key: "ss-student-1", name: "Demo Learner One", institution: "skillspring", role: "STUDENT" },
  { key: "ss-student-2", name: "Demo Learner Two", institution: "skillspring", role: "STUDENT" },
];

export const SEED_DEPARTMENTS = [
  { key: "cse", institution: "northbridge", name: "Computer Science & Engineering", code: "CSE", headKey: "nb-dept-head" },
  { key: "ece", institution: "northbridge", name: "Electronics & Communication", code: "ECE", headKey: null },
] as const;

export const SEED_PROGRAMS = [
  {
    key: "btech-cse", institution: "northbridge", departmentKey: "cse",
    name: "B.Tech Computer Science", durationLabel: "4 years",
    coordinatorKey: "nb-coordinator",
    objectives: ["Core computer science", "Full-stack development", "Industry readiness"],
  },
  {
    key: "fs-bootcamp", institution: "skillspring", departmentKey: null,
    name: "Full-Stack Bootcamp", durationLabel: "12 weeks",
    coordinatorKey: null,
    objectives: ["JavaScript and React", "Node.js APIs", "PostgreSQL"],
  },
] as const;
