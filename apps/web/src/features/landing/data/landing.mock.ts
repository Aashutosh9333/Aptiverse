// P01 Landing — sample/demo content only. No real users, reviews or hiring activity.
import type { JourneyStep, LandingPath, Pillar, SampleProject, SampleTask } from "../types/landing.types";
export const pillars: Pillar[] = [
  { name: "AptiLearn", desc: "Structured, free learning paths from first concept to production practice.", icon: "BookOpen", tone: "success" },
  { name: "AptiWorkspace", desc: "Personal notes beside every lesson, with backlinks and templates.", icon: "NotebookPen", tone: "cyan" },
  { name: "AptiLibrary", desc: "Curated free courses, documentation, papers and references.", icon: "LibraryBig", tone: "primary" },
  { name: "AptiProjects", desc: "Real-world engineering challenges with specs, tests and reviews.", icon: "FolderGit2", tone: "purple" },
  { name: "AptiOpenSource", desc: "Guided contributions, level by level, with a reviewer on every task.", icon: "GitPullRequest", tone: "warning" },
  { name: "AptiCommunity", desc: "Study rooms, discussions and peer review with fellow builders.", icon: "Users", tone: "cyan" },
  { name: "AptiResearch", desc: "Read papers, keep citation notes and reproduce results.", icon: "FlaskConical", tone: "primary" },
  { name: "AptiCareer", desc: "Verified evidence, interview practice and a profile employers can trust.", icon: "BadgeCheck", tone: "success" },
  { name: "AptiHire", desc: "Hiring based on reviewed work samples, not college prestige.", icon: "Briefcase", tone: "purple" },
];

export const paths: LandingPath[] = [
  { title: "JavaScript for Web Developers", level: "Beginner", modules: 5, lessons: 42, status: "Free · Live in pilot", live: true },
  { title: "React Frontend Developer", level: "Intermediate", modules: 8, lessons: 64, status: "Coming soon", live: false },
  { title: "Full-Stack MERN Developer", level: "Beginner to Advanced", modules: 12, lessons: 110, status: "Coming soon", live: false },
  { title: "Data Structures & Algorithms", level: "Intermediate", modules: 10, lessons: 90, status: "Coming soon", live: false },
];

export const journey: JourneyStep[] = [
  { step: "Learn", desc: "Master core concepts through interactive, structured lessons." },
  { step: "Practise", desc: "Reinforce skills in a cloud workspace with instant feedback." },
  { step: "Build", desc: "Ship real-world projects with clear specs and automated tests." },
  { step: "Contribute", desc: "Collaborate on open source with guided tasks and code review." },
  { step: "Grow", desc: "Turn verified evidence into career opportunities." },
];

export const sampleProjects: SampleProject[] = [
  { title: "Open Resource Finder", desc: "Search free courses, docs and papers. The pilot open-source project.", tags: ["JavaScript", "Vitest"], level: "L1–L5 tasks" },
  { title: "Full-Stack Task Management App", desc: "Kanban board with real-time updates, roles and a REST API.", tags: ["React", "Node.js"], level: "Sample project" },
  { title: "Open-Source Expense Tracker", desc: "Track currency conversion, budgets and monthly reports.", tags: ["TypeScript", "PostgreSQL"], level: "Sample project" },
];

export const sampleTasks: SampleTask[] = [
  { title: "Add empty-result test for resource search", meta: "Open Resource Finder · L2 Small fix · 48h claim" },
  { title: "Document keyboard navigation for the command palette", meta: "Open Resource Finder · L1 First contribution" },
  { title: "Best practices for structuring PostgreSQL connection pools", meta: "Community discussion · Sample" },
];
