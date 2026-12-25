import type { BankQuestion, FeedbackReport, InterviewTemplate, ScheduledSession, SessionRecord } from "../types/interview.types";

// Sample/fictional demonstration data. Ratings are practice-rubric illustrations,
// not certifications or hiring predictions.
export const sampleNote = "Sample data — practice ratings are not certifications or hiring predictions.";

export const kpis = [
  { label: "Completed Sessions", value: "12", sub: "Total completed practice interviews" },
  { label: "Practice Time", value: "8h 45m", sub: "Recorded interview practice" },
  { label: "Average Practice Rating", value: "76/100", sub: "8 comparable rubric-rated sessions" },
  { label: "Questions Practiced", value: "86", sub: "Across technical and behavioral topics" },
  { label: "Upcoming Sessions", value: "3", sub: "Scheduled personal practice" },
];

export const templates: InterviewTemplate[] = [
  { type: "technical", title: "Technical Interview", topics: "JavaScript · React · Node.js · SQL", duration: "30–45 min", durationMin: 45, action: "Start Practice" },
  { type: "coding", title: "Coding Interview", topics: "Arrays · Strings · Algorithms · DSA", duration: "30–60 min", durationMin: 45, action: "Start Coding" },
  { type: "system-design", title: "System Design Interview", topics: "APIs · Databases · Caching · Scalability", duration: "45–60 min", durationMin: 60, action: "Start Designing" },
  { type: "behavioral", title: "Behavioral Interview", topics: "STAR · Teamwork · Problem Solving", duration: "20–30 min", durationMin: 30, action: "Start Practice" },
  { type: "project", title: "Project Discussion", topics: "Architecture · Projects · Engineering Evidence", duration: "30–45 min", durationMin: 45, action: "Discuss Project" },
  { type: "full-mock", title: "Full Mock Interview", topics: "Technical · Coding · Behavioral", duration: "60–90 min", durationMin: 60, action: "Start Mock Interview" },
];

export const recommended = [
  { tag: "Frontend", title: "JavaScript & React Technical Interview", desc: "Hooks, closures, async patterns & state", type: "technical" as const, topics: ["JavaScript", "React"] },
  { tag: "Backend", title: "Backend Engineering Mock Interview", desc: "Node.js, REST APIs, auth & PostgreSQL", type: "technical" as const, topics: ["Node.js", "Express.js", "PostgreSQL"] },
  { tag: "Algorithms", title: "Data Structures & Algorithms — Arrays", desc: "Two pointers, sliding window & complexity", type: "coding" as const, topics: ["DSA"] },
];

export const recentSessions: SessionRecord[] = [
  { id: "INT-2026-012", title: "JavaScript Technical Interview", type: "technical", date: "Dec 23, 2026", durationMin: 32, rating: 82, status: "Completed", questions: 15 },
  { id: "INT-2026-011", title: "React Developer Mock Interview", type: "technical", date: "Dec 21, 2026", durationMin: 40, rating: 78, status: "Completed", questions: 12 },
  { id: "INT-2026-010", title: "PostgreSQL & SQL Interview", type: "technical", date: "Dec 19, 2026", durationMin: 35, rating: 74, status: "Completed", questions: 11 },
  { id: "INT-2026-009", title: "DSA Coding Interview", type: "coding", date: "Dec 17, 2026", durationMin: 45, rating: 68, status: "Completed", questions: 3 },
  { id: "INT-2026-008", title: "System Design Fundamentals", type: "system-design", date: "Dec 15, 2026", durationMin: 50, rating: null, status: "Completed", questions: 2 },
];

export const upcomingSeed: ScheduledSession[] = [
  { id: "SCH-1", title: "JavaScript Technical Interview", date: "2026-12-25", time: "10:00 AM", durationMin: 30, mode: "Self-practice" },
  { id: "SCH-2", title: "Backend Engineering Mock Interview", date: "2026-12-27", time: "4:00 PM", durationMin: 45, mode: "AI-assisted" },
  { id: "SCH-3", title: "System Design Fundamentals", date: "2026-12-29", time: "11:00 AM", durationMin: 45, mode: "Self-practice" },
];

export const focusAreas = [
  { label: "Algorithm Complexity", action: "Practice DSA", type: "coding" as const },
  { label: "Database Transactions", action: "Review Lesson", type: "technical" as const },
  { label: "System Design Trade-offs", action: "Start Design Practice", type: "system-design" as const },
  { label: "Technical Communication", action: "Practice Answer", type: "behavioral" as const },
];

export const checklistSeed = [
  { id: "c1", label: "Complete Junior Full-Stack profile", status: "Completed", done: true },
  { id: "c2", label: "Verify 2 portfolio projects", status: "Completed", done: true },
  { id: "c3", label: "Complete 5 JavaScript & React drills", status: "In Progress", done: false },
  { id: "c4", label: "Practice 10 STAR behavioral stories", status: "In Progress", done: false },
  { id: "c5", label: "Review PostgreSQL indexing & ACID", status: "Pending", done: false },
  { id: "c6", label: "Solve 15 medium array/string problems", status: "Pending", done: false },
  { id: "c7", label: "Complete 1 full-length mock interview", status: "Pending", done: false },
  { id: "c8", label: "Schedule peer/mentor feedback review", status: "Pending", done: false },
];

const q = (id: string, title: string, topic: string, type: BankQuestion["type"], difficulty: BankQuestion["difficulty"], prompt: string, modelPoints: string[], followUp: string): BankQuestion =>
  ({ id, title, topic, type, difficulty, prompt, modelPoints, followUp });

export const questionBank: BankQuestion[] = [
  q("Q-JS-01", "Explain the JavaScript event loop.", "JavaScript", "technical", "Intermediate", "Explain the JavaScript event loop, call stack, microtasks and macrotasks with an example.", ["call stack", "microtask queue", "macrotask", "promises before timers", "non-blocking"], "Where do Promise.then callbacks run relative to setTimeout(0)?"),
  q("Q-JS-02", "Closures and stale state in React", "React", "technical", "Intermediate", "What is a closure? How can stale closures cause bugs in React effects, and how do you fix them?", ["lexical scope", "captured variables", "dependency array", "functional updates", "refs"], "How does useCallback change this behaviour?"),
  q("Q-RE-01", "Server vs client components", "React", "technical", "Intermediate", "When do you use React Server Components vs Client Components in Next.js?", ["server rendering", "no client JS", "interactivity boundary", "data fetching", "bundle size"], "How do you pass data across the boundary?"),
  q("Q-NO-01", "Design a REST API with auth", "Node.js", "technical", "Intermediate", "Design a REST API in Express with authentication, validation and error handling.", ["resource routes", "JWT or session cookie", "Zod validation", "status codes", "rate limiting"], "How do you version this API without breaking clients?"),
  q("Q-PG-01", "How do PostgreSQL transactions work?", "PostgreSQL", "technical", "Intermediate", "Explain ACID, isolation levels and when you would use SELECT ... FOR UPDATE.", ["atomicity", "isolation levels", "row locks", "deadlocks", "rollback"], "What anomaly does READ COMMITTED still allow?"),
  q("Q-PG-02", "Indexing strategy for a slow query", "PostgreSQL", "technical", "Advanced", "A query filtering by user_id and created_at is slow. How do you diagnose and fix it?", ["EXPLAIN ANALYZE", "composite index", "column order", "selectivity", "write cost"], "When would a partial index help?"),
  q("Q-DSA-01", "Two Sum with a hash map", "DSA", "coding", "Beginner", "Given an array and a target, return indices of two numbers that add up to the target.", ["hash map", "O(n) time", "complement lookup", "edge cases"], "How does the approach change for a sorted array?"),
  q("Q-DSA-02", "Longest substring without repeating characters", "DSA", "coding", "Intermediate", "Find the length of the longest substring without repeating characters.", ["sliding window", "last seen index", "O(n)", "window shrink"], "What is the space complexity and why?"),
  q("Q-SD-01", "Design a scalable REST API.", "System Design", "system-design", "Intermediate", "Design a scalable REST API for a learning platform with 100k daily users.", ["load balancer", "stateless services", "caching", "database indexing", "rate limiting", "observability"], "Where is your first bottleneck at 10x traffic?"),
  q("Q-SD-02", "Design a URL shortener", "System Design", "system-design", "Beginner", "Design a URL shortener with analytics and expiry.", ["hash or base62 id", "redirect cache", "write vs read ratio", "expiry job"], "How do you avoid collisions?"),
  q("Q-BH-01", "Tell me about a difficult bug", "Behavioral", "behavioral", "Beginner", "Tell me about a difficult bug you fixed. Use the STAR structure.", ["situation", "task", "action", "result", "measurable outcome"], "What would you do differently today?"),
  q("Q-BH-02", "Disagreement with a teammate", "Behavioral", "behavioral", "Intermediate", "Describe a time you disagreed with a teammate on a technical decision.", ["listen first", "data over opinion", "prototype", "respectful outcome"], "How did the relationship change afterwards?"),
  q("Q-PR-01", "Explain your FarmWork architecture", "Projects", "project", "Intermediate", "Walk me through your project's architecture, data model and hardest trade-off.", ["modules", "PostgreSQL schema", "auth and roles", "trade-offs", "testing"], "What breaks first if users grow 100x?"),
  q("Q-TS-01", "TypeScript generics in practice", "TypeScript", "technical", "Intermediate", "Where have generics improved your code? Show a typed API response helper.", ["type parameters", "constraints", "inference", "discriminated unions"], "When is `unknown` safer than `any`?"),
  q("Q-TE-01", "Testing strategy for an Express API", "Testing", "technical", "Intermediate", "How do you test an Express + PostgreSQL API end to end?", ["unit tests", "integration tests", "test database", "supertest", "CI"], "What do you mock and what do you never mock?"),
];

export const seededFeedback: FeedbackReport = {
  sessionId: "INT-2026-012", title: "JavaScript Technical Interview", durationMin: 32, questionCount: 15,
  criteria: [
    { name: "Technical Accuracy", score: 86, note: "Correct on event loop, promises and closures." },
    { name: "Conceptual Understanding", score: 84, note: "Connected concepts to real project examples." },
    { name: "Problem-Solving Reasoning", score: 80, note: "Structured approach; clarify constraints earlier." },
    { name: "Answer Structure", score: 78, note: "Lead with the short answer, then expand." },
    { name: "Technical Communication", score: 82, note: "Clear pace; fewer filler phrases." },
  ],
  strengths: ["Clear explanations of asynchronous JavaScript, promises and microtasks."],
  improvements: ["Practice concurrency, parallelism, error handling and structured technical explanations."],
  nextSteps: ["Complete 5 JavaScript & React drills", "Review PostgreSQL indexing & ACID", "Schedule a peer feedback review"],
  questionFeedback: [
    { questionId: "Q-JS-01", title: "Explain the JavaScript event loop.", yourAnswer: "JavaScript runs on a single thread with a call stack. Async callbacks wait in queues; microtasks from promises run before macrotasks like timers.", score: 88, strengths: "Correct ordering of microtasks vs macrotasks.", improve: "Add a concrete code example and mention rendering between tasks.", modelPoints: ["call stack", "microtask queue", "macrotask", "promises before timers", "non-blocking"] },
    { questionId: "Q-JS-02", title: "Closures and stale state in React", yourAnswer: "A closure captures variables from its lexical scope. In effects, missing dependencies capture stale values.", score: 80, strengths: "Named the stale-closure failure mode.", improve: "Mention functional state updates and refs as fixes.", modelPoints: ["lexical scope", "captured variables", "dependency array", "functional updates", "refs"] },
  ],
  source: "AI-assisted practice rubric (simulated demo)",
};

export const ratingTrend = [
  { label: "Dec 3", value: 60 }, { label: "Dec 5", value: 64 }, { label: "Dec 7", value: 66 },
  { label: "Dec 10", value: 67 }, { label: "Dec 13", value: 70 }, { label: "Dec 17", value: 74 },
  { label: "Dec 19", value: 76 }, { label: "Dec 21", value: 78 }, { label: "Dec 23", value: 82 },
];
export const topicCoverage = [
  { topic: "JavaScript", practiced: 24, avg: 82 }, { topic: "React", practiced: 18, avg: 78 },
  { topic: "Node.js", practiced: 14, avg: 76 }, { topic: "PostgreSQL", practiced: 11, avg: 74 },
  { topic: "DSA", practiced: 12, avg: 68 }, { topic: "System Design", practiced: 7, avg: 71 },
];
export const allTopics = ["JavaScript", "TypeScript", "React", "Node.js", "Express.js", "PostgreSQL", "DSA", "System Design", "Behavioral", "Testing"];
export const roles = ["Junior Full-Stack Developer", "Frontend Developer", "Backend Developer", "React Developer", "Node.js Developer"];
export const sampleProjects = ["FarmWork — farm work & ledger platform", "DEVNOTES — knowledge publishing CMS", "APTIVERSE — learning ecosystem prototype"];
export const sampleJobs = ["Junior Full-Stack Developer · StackLabs · ₹5–8 LPA", "React Developer · Remote · ₹4–7 LPA", "Backend Developer (Node.js) · Pune Hybrid"];
