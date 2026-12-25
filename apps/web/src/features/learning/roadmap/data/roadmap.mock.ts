// P04 Course Roadmap — sample/demo curriculum data.
import type { RoadmapPhase, TopicGroupData } from "../types/roadmap.types";

export const phases: RoadmapPhase[] = [
  {
    title: "Phase 01 — Web Development Foundations", progress: "4 of 4 completed",
    modules: [
      { n: "01", title: "Internet & Web Fundamentals", meta: "6 lessons · 8 hours · 100% · Completed", status: "completed" },
      { n: "02", title: "HTML5 Fundamentals", meta: "8 lessons · 8 hours · 100% · Completed", status: "completed" },
      { n: "03", title: "CSS3 Mastery", meta: "12 lessons · 16 hours · 100% · Completed", status: "completed" },
      { n: "04", title: "Git & GitHub", meta: "6 lessons · 10 hours · 100% · Completed", status: "completed" },
    ],
  },
  {
    title: "Phase 02 — Programming & Frontend Engineering", progress: "1 module in progress",
    modules: [
      { n: "05", title: "JavaScript Mastery", meta: "16 lessons · 8 of 16 lessons completed · 50% progress", status: "progress" },
      { n: "06", title: "TypeScript Essentials", meta: "8 lessons · 20 hours · Not Started", status: "notstarted" },
      { n: "07", title: "DSA Using JavaScript", meta: "18 lessons · 60 hours · Not Started", status: "notstarted" },
      { n: "08", title: "React.js Mastery", meta: "14 lessons · 38 hours · Not Started", status: "notstarted" },
      { n: "09", title: "Tailwind CSS & Responsive Design", meta: "8 lessons · 15 hours · Not Started", status: "notstarted" },
    ],
  },
  {
    title: "Phase 03 — Backend & Database Engineering", progress: "0 of 5 completed",
    modules: [
      { n: "10", title: "Node.js Runtime", meta: "8 lessons · 25 hours · Not Started", status: "notstarted" },
      { n: "11", title: "Express.js & REST APIs", meta: "10 lessons · 24 hours · Not Started", status: "notstarted" },
      { n: "12", title: "PostgreSQL Mastery", meta: "15 lessons · 40 hours · Not Started", status: "notstarted" },
      { n: "13", title: "Prisma ORM & Database Integration", meta: "8 lessons · 18 hours · Not Started", status: "notstarted" },
      { n: "14", title: "Authentication & Authorization", meta: "8 lessons · 18 hours · Not Started", status: "notstarted" },
    ],
  },
  {
    title: "Phase 04 — Production Engineering", progress: "0 of 4 completed",
    modules: [
      { n: "15", title: "Testing & Debugging", meta: "8 lessons · 20 hours · Not Started", status: "notstarted" },
      { n: "16", title: "Docker & DevOps Fundamentals", meta: "8 lessons · 24 hours · Not Started", status: "notstarted" },
      { n: "17", title: "System Design Fundamentals", meta: "14 lessons · 45 hours · Not Started", status: "notstarted" },
      { n: "18", title: "Production Capstone Project", meta: "4 lessons · 40 hours · Not Started", status: "notstarted" },
    ],
  },
];
export const topicGroups: TopicGroupData[] = [
  { title: "Topic Group 01 — JavaScript Fundamentals", status: "Completed", topics: [["Introduction to JavaScript", "15 min"], ["Variables and Data Types", "20 min"], ["Operators and Conditions", "20 min"], ["Loops and Iteration", "25 min"]] },
  { title: "Topic Group 02 — Functions & Data Structures", status: "Completed", topics: [["Functions and Parameters", "25 min"], ["Arrays and Array Methods", "30 min"], ["Objects and Destructuring", "35 min"], ["Scope and Scope Chain", "30 min"]] },
  { title: "Topic Group 03 — JavaScript Internals", status: "In Progress", topics: [["Closures & Lexical Environment", "Interactive lesson · 25 minutes · 3 exercises"], ["Hoisting and Execution Context", "20 min"], ["Call Stack and Memory Heap", "25 min"], ["Prototypes and Inheritance", "30 min"], ["The this Keyword", "20 min"]] },
  { title: "Topic Group 04 — Asynchronous JavaScript", status: "Not Started", topics: [["Callbacks and Promises", "30 min"], ["Async/Await and Error Loop", "30 min"], ["Fetch API and Error Handling", "25 min"]] },
];
export const tabs: string[] = ["Roadmap", "Overview", "Resources", "Projects", "Assessments", "My Notes"];
export const skills: string[] = ["HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Tailwind CSS", "Node.js", "Express.js", "PostgreSQL", "Prisma", "REST APIs", "Git", "Docker", "Testing", "System Design"];
