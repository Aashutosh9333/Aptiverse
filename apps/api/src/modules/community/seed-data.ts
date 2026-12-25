// B12 seed reference data: 13 categories, tags, fictional developers and
// seeded discussions covering all six modes (plus an attachable poll and
// a moderator-pinned announcement discussion). Seeded people are fictional
// non-login accounts (@aptiverse.local, no credential) and are labelled as
// fictional in their profile summary; seeded threads are create-if-absent
// so re-seeding never overwrites real edits, votes or follows.

export const SEED_CATEGORIES = [
  { slug: "general-discussion", name: "General Discussion", description: "Community-wide engineering conversation.", icon: "messages-square" },
  { slug: "javascript", name: "JavaScript", description: "Language fundamentals, async patterns and the runtime.", icon: "braces" },
  { slug: "typescript", name: "TypeScript", description: "Types, generics and large-codebase TypeScript.", icon: "file-type" },
  { slug: "react", name: "React & Frontend", description: "Components, hooks, rendering and frontend architecture.", icon: "component" },
  { slug: "backend-apis", name: "Backend & APIs", description: "Node.js, Express, API design and services.", icon: "server" },
  { slug: "databases", name: "Databases", description: "PostgreSQL, SQL, indexes, transactions and Prisma.", icon: "database" },
  { slug: "system-design", name: "System Design", description: "Architecture, scaling, caching and distributed systems.", icon: "network" },
  { slug: "devops-cloud", name: "DevOps & Cloud", description: "CI/CD, containers, deployment and observability.", icon: "cloud" },
  { slug: "ai-engineering", name: "AI Engineering", description: "LLMs, RAG, agents and applied machine learning.", icon: "sparkles" },
  { slug: "open-source", name: "Open Source", description: "Contributions, maintainers and community projects.", icon: "git-pull-request" },
  { slug: "career", name: "Career", description: "Interviews, portfolios, growth and job search.", icon: "briefcase" },
  { slug: "projects-showcase", name: "Projects & Showcase", description: "Share what you built and the decisions behind it.", icon: "rocket" },
  { slug: "code-review", name: "Code Review & Feedback", description: "Ask for structured feedback on real code.", icon: "scan-eye" },
] as const;

export const SEED_TAGS = [
  ["javascript", "JavaScript"], ["typescript", "TypeScript"], ["react", "React"],
  ["nextjs", "Next.js"], ["nodejs", "Node.js"], ["express", "Express.js"],
  ["postgresql", "PostgreSQL"], ["prisma", "Prisma"], ["sql", "SQL"],
  ["architecture", "Architecture"], ["system-design", "System Design"],
  ["backend", "Backend"], ["frontend", "Frontend"], ["testing", "Testing"],
  ["career", "Career"], ["open-source", "Open Source"], ["ai", "AI"],
  ["generics", "Generics"], ["closures", "Closures"], ["performance", "Performance"],
  ["security", "Security"], ["beginner", "Beginner"], ["code-review", "Code Review"],
  ["learning", "Learning"],
] as const;

export const SEED_USERS = [
  { key: "priya", name: "Priya Sharma", handle: "priya-sharma", headline: "Full-Stack Developer" },
  { key: "daniel", name: "Daniel Kim", handle: "daniel-kim", headline: "Senior Software Engineer" },
  { key: "sarah", name: "Sarah Chen", handle: "sarah-chen", headline: "Engineering Reviewer" },
  { key: "meera", name: "Meera Desai", handle: "meera-desai", headline: "Backend Developer" },
  { key: "arjun", name: "Arjun Mehta", handle: "arjun-mehta", headline: "Junior Software Developer" },
  { key: "emily", name: "Emily Carter", handle: "emily-carter", headline: "Software Developer" },
] as const;

export interface SeedPost {
  key: string;
  author: string;
  kind: "ANSWER" | "COMMENT";
  body: string;
  parentKey?: string;
  accepted?: boolean;
  votes: Record<string, 1 | -1>;
}

export interface SeedThread {
  key: string;
  type: "question" | "discussion" | "article" | "showcase" | "code-feedback" | "resource";
  title: string;
  body: string;
  category: string;
  tags: string[];
  author: string;
  hoursAgo: number;
  pinned?: boolean;
  announcement?: boolean;
  codeSnippet?: { language: string; code: string; filename?: string };
  votes: Record<string, 1 | -1>;
  posts: SeedPost[];
  poll?: {
    question: string;
    selectionMode: "single" | "multiple";
    options: string[];
    votes: Record<string, number[]>;
  };
}

export const SEED_THREADS: SeedThread[] = [
  {
    key: "express-structure",
    type: "question",
    title: "How should I structure a production-grade Express.js backend?",
    body: "I am migrating a monolithic Express API into a modular architecture with TypeScript and Prisma. Should I group files by technical layer (controllers, services, repositories) or by feature module? What has worked for you at production scale, and where do shared helpers live without becoming a junk drawer?",
    category: "backend-apis",
    tags: ["nodejs", "express", "architecture", "typescript"],
    author: "priya",
    hoursAgo: 5,
    codeSnippet: {
      language: "text",
      code: "apps/api/src/\n  modules/\n  middleware/\n  config/\n  app.ts",
      filename: "structure.txt",
    },
    votes: { daniel: 1, sarah: 1, meera: 1, emily: 1 },
    posts: [
      {
        key: "express-answer-modules",
        author: "daniel",
        kind: "ANSWER",
        body: "Group by feature module. Each module owns its routes, service and core rules; cross-cutting concerns (auth, errors, rate limits) live in middleware/shared. Layer-first folders force every change to touch four directories and hide which files belong together. Keep a strict rule: modules may import shared code, never another module's internals — go through its service entry point.",
        accepted: true,
        votes: { priya: 1, sarah: 1, meera: 1, arjun: 1 },
      },
      {
        key: "express-answer-repos",
        author: "meera",
        kind: "ANSWER",
        body: "We use feature modules with a thin service layer and Prisma called directly from services. A repository layer only paid off when we had two data sources. Add it when the pain is real, not by default.",
        votes: { priya: 1, emily: 1 },
      },
      {
        key: "express-comment-thanks",
        author: "priya",
        kind: "COMMENT",
        parentKey: "express-answer-modules",
        body: "The \"no cross-module internals\" rule is exactly the boundary I was missing. Thank you!",
        votes: { daniel: 1 },
      },
    ],
  },
  {
    key: "modular-monolith",
    type: "discussion",
    title: "Modular monolith first: why most teams reach for microservices too early",
    body: "After splitting two systems and merging one back, I have strong opinions. A well-boundaried modular monolith gives you most of the benefit with a fraction of the operational cost. Where is the line for you — team size, deploy cadence, or genuinely different scaling profiles?",
    category: "system-design",
    tags: ["architecture", "system-design", "backend"],
    author: "daniel",
    hoursAgo: 26,
    votes: { priya: 1, sarah: 1, meera: 1, emily: 1, arjun: 1 },
    posts: [
      {
        key: "monolith-comment-sarah",
        author: "sarah",
        kind: "COMMENT",
        body: "The trigger I trust is independent deployability pain: when two teams block each other's releases weekly, a boundary is real. Until then it is speculation with network latency.",
        votes: { daniel: 1, priya: 1 },
      },
      {
        key: "monolith-comment-arjun",
        author: "arjun",
        kind: "COMMENT",
        body: "As a junior, one repo I can run end-to-end taught me more in a month than a year of reading about distributed systems.",
        votes: { emily: 1 },
      },
    ],
    poll: {
      question: "What is your default starting architecture for a new product?",
      selectionMode: "single",
      options: ["Modular monolith", "Microservices from day one", "Serverless functions", "It depends on the team"],
      votes: { priya: [0], sarah: [0], meera: [3], emily: [0], arjun: [0] },
    },
  },
  {
    key: "postgres-indexes",
    type: "article",
    title: "PostgreSQL indexes explained with EXPLAIN ANALYZE: a field guide",
    body: "Composite index column order, partial indexes, and why your index is not being used. This guide walks through a real N+1 fix that took a query from 2.3s to 41ms, reading the planner output line by line: seq scan vs index scan, rows removed by filter, and the moment statistics — not the index — were the actual problem. Rule of thumb: index for the query you have, measure with EXPLAIN ANALYZE, and delete indexes nobody reads.",
    category: "databases",
    tags: ["postgresql", "sql", "performance"],
    author: "meera",
    hoursAgo: 50,
    codeSnippet: {
      language: "sql",
      code: "EXPLAIN ANALYZE\nSELECT * FROM tasks\nWHERE assignee_id = $1 AND status = 'open'\nORDER BY created_at DESC;",
      filename: "explain.sql",
    },
    votes: { daniel: 1, priya: 1, sarah: 1, emily: 1 },
    posts: [
      {
        key: "indexes-comment-daniel",
        author: "daniel",
        kind: "COMMENT",
        body: "The statistics point is underrated. ANALYZE after bulk loads has fixed more \"broken index\" reports than any index change.",
        votes: { meera: 1, sarah: 1 },
      },
    ],
  },
  {
    key: "task-platform-showcase",
    type: "showcase",
    title: "Showcase: full-stack task platform with engineering review",
    body: "Built with React, TypeScript, Node.js, PostgreSQL and Prisma. It passed an engineering review against ten criteria — sharing the architecture decisions, the review feedback that stung, and what I changed afterwards. Happy to answer questions about the auth model and the optimistic UI rollback logic.",
    category: "projects-showcase",
    tags: ["react", "nodejs", "postgresql", "prisma"],
    author: "emily",
    hoursAgo: 74,
    votes: { priya: 1, daniel: 1, arjun: 1 },
    posts: [
      {
        key: "showcase-comment-arjun",
        author: "arjun",
        kind: "COMMENT",
        body: "The rollback logic write-up alone was worth it. How did you test the failure path?",
        votes: { emily: 1 },
      },
      {
        key: "showcase-comment-emily",
        author: "emily",
        kind: "COMMENT",
        parentKey: "showcase-comment-arjun",
        body: "A fake API layer with deterministic failure injection in tests — every mutation has a forced-failure case asserting the UI returns to the server state.",
        votes: { arjun: 1, priya: 1 },
      },
    ],
  },
  {
    key: "generics-feedback",
    type: "code-feedback",
    title: "Code feedback: generic API response wrapper losing inference",
    body: "I want ApiResponse<T> to preserve the payload type through my fetch helper, but inference collapses to unknown whenever I add an error branch. Minimal reproduction below — where is the type being widened, and is a discriminated union the right shape here?",
    category: "code-review",
    tags: ["typescript", "generics", "code-review"],
    author: "priya",
    hoursAgo: 10,
    codeSnippet: {
      language: "typescript",
      code: "type ApiResponse<T> =\n  | { ok: true; data: T }\n  | { ok: false; error: string };",
      filename: "api-response.ts",
    },
    votes: { sarah: 1, emily: 1 },
    posts: [
      {
        key: "generics-answer-sarah",
        author: "sarah",
        kind: "ANSWER",
        body: "The union is right; the widening usually happens in the helper's return annotation. Annotate the function as Promise<ApiResponse<T>> and let T be inferred from a type parameter on the helper itself, not from the argument. Also mark ok as a literal via `as const` at construction sites if you build responses manually.",
        votes: { priya: 1, daniel: 1 },
      },
    ],
  },
  {
    key: "learning-resources",
    type: "resource",
    title: "Resource sharing: the PostgreSQL and TypeScript references I actually reopen",
    body: "Sharing the small set of references that survive my bookmark cleanups: the PostgreSQL docs on indexes and EXPLAIN, the TypeScript handbook section on generics, and MDN's closure guide. Each earned its place by answering a production question, not by being comprehensive. Add yours — one link and one sentence on when it saved you.",
    category: "general-discussion",
    tags: ["learning", "postgresql", "typescript"],
    author: "sarah",
    hoursAgo: 98,
    votes: { meera: 1, arjun: 1, emily: 1 },
    posts: [
      {
        key: "resources-comment-meera",
        author: "meera",
        kind: "COMMENT",
        body: "Adding the Prisma relation-query docs — the N+1 section saved our review queue page.",
        votes: { sarah: 1 },
      },
    ],
  },
  {
    key: "first-oss-pr",
    type: "question",
    title: "My first open-source PR has been waiting for review for 3 weeks — what now?",
    body: "I picked a good-first-issue, followed the contributing guide, and CI is green. No maintainer response yet. How long should I wait before a polite ping, and what should it say without sounding entitled?",
    category: "open-source",
    tags: ["open-source", "career", "beginner"],
    author: "arjun",
    hoursAgo: 3,
    votes: { priya: 1, emily: 1 },
    posts: [],
  },
  {
    key: "community-announcement",
    type: "discussion",
    title: "Announcement: community guidelines and how moderation works here",
    body: "Welcome to the Aptiverse community. Six discussion modes, one rule above all: be specific and be kind. Reports go to human moderators — report volume never auto-enforces anything. Accepted answers and helpful votes build community reputation, which is separate from learning progress and verified skill evidence. Pinning this so new members see it first.",
    category: "general-discussion",
    tags: ["learning", "beginner"],
    author: "sarah",
    hoursAgo: 120,
    pinned: true,
    announcement: true,
    votes: { priya: 1, daniel: 1, meera: 1, arjun: 1, emily: 1 },
    posts: [
      {
        key: "announcement-comment-priya",
        author: "priya",
        kind: "COMMENT",
        body: "The separation between reputation and verified evidence is exactly right. Helpfulness and proven skill are different signals.",
        votes: { sarah: 1, daniel: 1 },
      },
    ],
  },
];
