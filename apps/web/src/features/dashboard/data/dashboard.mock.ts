// P02 Personal Dashboard — sample/demo data only (Alex Morgan is fictional).
import { BookOpen, Briefcase, Clock, Code2, Flame, FlaskConical, FolderGit2, GitPullRequest, NotebookPen, Users } from "lucide-react";
import type { DashboardProject, DashboardStat, Deadline, PlanTask, QuickLink } from "../types/dashboard.types";

export const stats: DashboardStat[] = [
  { label: "Learning Time", value: "24h 35m", sub: "Learning this month", chip: "+12% vs last month", icon: Clock, tone: "bg-pill text-primary-strong" },
  { label: "Learning Progress", value: "68%", sub: "34 of 50 lessons", chip: "Active learning path", icon: BookOpen, tone: "bg-pill text-accent-purple" },
  { label: "Active Projects", value: "04", sub: "Projects in progress", chip: "2 due this week", icon: FolderGit2, tone: "bg-pill text-accent-cyan" },
  { label: "Current Streak", value: "12 days", sub: "Learning streak", chip: "Best: 21 days", icon: Flame, tone: "bg-error-soft text-error-strong" },
];
export const plan: PlanTask[] = [
  { t: "Complete JavaScript lesson", done: true },
  { t: "Solve 3 array problems", done: true },
  { t: "Review PostgreSQL notes", done: true },
  { t: "Update portfolio project", done: false },
  { t: "Read React documentation", done: false },
];
export const projects: DashboardProject[] = [
  { name: "Farm Management Platform", tags: ["React", "TypeScript", "PostgreSQL"], status: "In Progress", pct: 72, updated: "Updated today" },
  { name: "Developer Portfolio", tags: ["React", "Tailwind CSS"], status: "In Progress", pct: 45, updated: "Updated yesterday" },
  { name: "REST API Task Manager", tags: ["Node.js", "Express.js"], status: "In Review", pct: 90, updated: "Updated 2d ago" },
];
export const skills: readonly (readonly [string, number])[] = [["JavaScript", 78], ["React", 65], ["TypeScript", 42], ["PostgreSQL", 58], ["Node.js", 50]] as const;
export const deadlines: Deadline[] = [
  { d: "DEC 24", t: "JavaScript Assessment", s: "Due tomorrow" },
  { d: "DEC 26", t: "Portfolio Project Review", s: "In 3 days" },
  { d: "DEC 28", t: "Open Source Contribution", s: "In 5 days" },
];
export const activity: string[][] = [
  ["Completed JavaScript Closures lesson", "30m ago"],
  ["Solved Array Traversal exercise", "2h ago"],
  ["Updated Farm Management Platform", "Yesterday"],
  ["Saved PostgreSQL documentation", "Yesterday"],
  ["Commented on an open-source issue", "2 days ago"],
];
export const quick: QuickLink[] = [
  { label: "Learning Paths", href: "/learn", icon: BookOpen },
  { label: "My Notes", href: "/workspace", icon: NotebookPen },
  { label: "Practice Problems", href: "/learn", icon: Code2 },
  { label: "Projects", href: "/projects", icon: FolderGit2 },
  { label: "Open Source", href: "/open-source", icon: GitPullRequest },
  { label: "Community", href: "/community", icon: Users },
  { label: "Research", href: "/research", icon: FlaskConical },
  { label: "Career", href: "/career", icon: Briefcase },
];
