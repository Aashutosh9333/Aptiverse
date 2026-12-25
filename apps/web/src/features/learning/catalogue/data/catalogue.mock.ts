// P03 Course Catalogue — sample/demo catalogue data. Only JavaScript path is pilot-live.
import { Bookmark, BookOpen, CheckCircle2, Clock } from "lucide-react";
import type { CatalogueStat, ContinueItem, Course, LearningPath } from "../types/catalogue.types";

export const courses: Course[] = [
  { code: "H5", title: "HTML5 Fundamentals", category: "Frontend", desc: "Master semantic markup, accessible forms, media elements, and modern HTML APIs.", level: "Beginner", meta: "8 modules · 32 lessons · 12 hours · 3 practical projects", tone: "bg-error-soft text-error-strong" },
  { code: "C3", title: "CSS3 Mastery", category: "Frontend", desc: "Deep dive into Flexbox, CSS Grid, custom properties, responsive layouts and animations.", level: "Beginner", meta: "12 modules · 48 lessons · 24 hours · 5 practical projects", tone: "bg-pill text-accent-cyan" },
  { code: "JS", title: "JavaScript Mastery", category: "Programming", desc: "Understand closures, prototypes, async/await, event loop internals, and modern ES modules.", level: "Beginner to Advanced", meta: "16 modules · 80 lessons · 45 hours · 8 practical projects", enrolled: 68, tone: "bg-warning-soft text-warning-strong" },
  { code: "Re", title: "React.js Mastery", category: "Frontend", desc: "Build scalable component architectures with hooks, state management and performance patterns.", level: "Intermediate", meta: "14 modules · 65 lessons · 38 hours · 6 practical projects", tone: "bg-pill text-accent-cyan" },
  { code: "TS", title: "TypeScript Essentials", category: "Programming", desc: "Write type-safe JavaScript with generics, discriminated unions, utility types and strict config.", level: "Intermediate", meta: "10 modules · 42 lessons · 20 hours · 4 practical projects", tone: "bg-pill text-primary-strong" },
  { code: "TW", title: "Tailwind CSS Mastery", category: "Frontend", desc: "Rapidly craft modern design systems, custom themes, dark mode, and responsive interfaces.", level: "Beginner", meta: "8 modules · 36 lessons · 15 hours · 4 practical projects", tone: "bg-pill text-accent-cyan" },
  { code: "No", title: "Node.js Mastery", category: "Backend", desc: "Master streams, buffers, worker threads, event-driven architecture, and production APIs.", level: "Intermediate", meta: "12 modules · 58 lessons · 32 hours · 5 practical projects", tone: "bg-success-soft text-success-strong" },
  { code: "Ex", title: "Express.js & REST APIs", category: "Backend", desc: "Design clean RESTful endpoints, middleware pipelines, JWT auth, validation and error handling.", level: "Intermediate", meta: "10 modules · 46 lessons · 24 hours · 4 practical projects", tone: "bg-surface-subtle text-muted" },
  { code: "PG", title: "PostgreSQL Mastery", category: "Database", desc: "Master relational modeling, indexing, query optimization, transactions, and Prisma ORM.", level: "Beginner to Advanced", meta: "15 modules · 75 lessons · 40 hours · 6 practical projects", enrolled: 42, tone: "bg-pill text-primary-strong" },
  { code: "DS", title: "DSA Using JavaScript", category: "DSA", desc: "Solve 150+ algorithmic challenges covering trees, graphs, dynamic programming and patterns.", level: "Beginner to Advanced", meta: "18 modules · 150 practice problems · 60 hours", tone: "bg-pill text-accent-purple" },
  { code: "Git", title: "Git & GitHub", category: "Developer Tools", desc: "Master branching, rebasing, pull requests, conflict resolution, and open-source workflows.", level: "Beginner", meta: "8 modules · 30 lessons · 12 hours · 3 practical projects", tone: "bg-error-soft text-error-strong" },
  { code: "SD", title: "System Design Fundamentals", category: "System Design", desc: "Architect distributed systems with load balancers, sharding, message queues, and caching.", level: "Advanced", meta: "14 modules · 60 lessons · 45 hours · 8 case studies", tone: "bg-pill text-accent-purple" },
];
export const paths: LearningPath[] = [
  { badges: ["PG", "Ex", "Re", "No"], title: "Full-Stack PERN Developer", desc: "Master PostgreSQL, Express, React, and Node.js to architect, build, and deploy production apps.", level: "Beginner to Advanced", meta: "18 modules · 120 lessons · 12 projects · 120 days" },
  { badges: ["H5", "C3", "JS", "Re"], title: "Frontend Developer", desc: "Build responsive, accessible, and high-performance user interfaces with modern tooling.", level: "Beginner to Advanced", meta: "14 modules · 96 lessons · 8 projects · 90 days" },
  { badges: ["No", "Ex", "PG", "Rd"], title: "Backend Developer", desc: "Design scalable APIs, relational schemas, caching layers, and distributed backend systems.", level: "Intermediate", meta: "16 modules · 110 lessons · 10 projects · 100 days" },
];
export const chips: string[] = ["All Topics", "Frontend", "Backend", "Full Stack", "Database", "DSA", "DevOps", "AI & ML", "System Design", "Cybersecurity", "Programming"];
export const stats: CatalogueStat[] = [
  { label: "Enrolled Courses", value: "06", sub: "3 currently active", icon: BookOpen },
  { label: "Completed Courses", value: "04", sub: "Keep building your skills", icon: CheckCircle2 },
  { label: "Total Learning Time", value: "48h", sub: "12h this month", icon: Clock },
  { label: "Saved Courses", value: "08", sub: "Your learning wishlist", icon: Bookmark },
];
export const tabs: string[] = ["All Courses", "Learning Paths", "My Learning", "Saved", "Completed"];

export const continueItems: ContinueItem[] = [
  { code: "JS", title: "JavaScript Mastery", sub: "Functions & Scope · Closures and Lexical Environment", pct: 68, meta: "34 of 50 lessons · 25 minutes left", cta: "Resume Learning", href: "/learn/javascript/closures" },
  { code: "PG", title: "PostgreSQL Mastery", sub: "Database Fundamentals · Primary and Foreign Keys", pct: 42, meta: "21 of 50 lessons · 20 minutes left", cta: "Continue", href: "/learn/postgresql" },
];
