import {
  CheckCircle2, Clock, Code2, GitPullRequest, type LucideIcon,
} from "lucide-react";
import type { BoardTab, SourceFilter } from "../types/board.types";

// Static P08 page data (demo catalogue copy). Tasks live in tasks.mock.ts.
export const tabs: BoardTab[] = ["Discover Tasks", "Explore Projects", "My Contributions", "Saved Opportunities", "My Reviews"];
export const chips = ["All Tasks", "Good First Issue", "Help Wanted", "Beginner Friendly", "Frontend", "Backend", "Database", "Documentation", "Testing", "DevOps"];
export const sourceOptions: SourceFilter[] = ["All Opportunities", "Aptiverse Tasks", "GitHub Issues"];
export const searchFilterButtons = ["Technology", "Difficulty ▾", "Task Type ▾"];

export type BoardStat = { icon: LucideIcon; label: string; value: string; sub: string };
export const boardStats: BoardStat[] = [
  { icon: GitPullRequest, label: "My Contributions", value: "12", sub: "All submitted contributions" },
  { icon: Code2, label: "Active Tasks", value: "03", sub: "Currently in progress" },
  { icon: Clock, label: "Under Review", value: "02", sub: "Awaiting feedback" },
  { icon: CheckCircle2, label: "Accepted Contributions", value: "07", sub: "Reviewed and accepted" },
];

export const readiness = [
  ["Complete Git & PR workflow", true],
  ["Set up local dev environment", true],
  ["Read code of conduct", true],
  ["Connect GitHub account", false],
  ["Claim your first task", false],
] as const;

export const recommendedProjects = [
  { title: "Aptiverse Learning Platform", count: "8 available tasks" },
  { title: "Aptiverse Resource Library", count: "5 available tasks" },
  { title: "Aptiverse Developer Toolkit", count: "4 available tasks" },
];

export const recentActivity = [
  { when: "Today", what: "Submitted resource filtering implementation" },
  { when: "Yesterday", what: "Received review feedback" },
  { when: "Dec 21", what: "Completed accessibility improvement" },
  { when: "Dec 20", what: "Saved PostgreSQL optimization task" },
];
