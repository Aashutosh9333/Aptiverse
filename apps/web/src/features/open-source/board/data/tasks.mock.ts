// P08 demo tasks — fictional catalogue until GitHub/task API is connected.
// Internal Aptiverse Tasks and external GitHub issues stay clearly separated.
export type Task = {
  id: string; repo: string; title: string; level: "Beginner" | "Intermediate" | "Advanced";
  kind: string; tags: string[]; hours: string; source: "Aptiverse Task" | "External Issue — Demo";
  match?: string;
};
export const tasks: Task[] = [
  { id: "APT-104", repo: "aptiverse / learning-platform", title: "Implement reusable course progress component", level: "Beginner", kind: "Feature", tags: ["React", "TypeScript", "Tailwind CSS"], hours: "2–3 hours", source: "Aptiverse Task", match: "Matches your current React learning progress." },
  { id: "APT-108", repo: "aptiverse / resource-library", title: "Add resource search and category filtering", level: "Intermediate", kind: "Feature", tags: ["React", "TypeScript", "PostgreSQL"], hours: "4–6 hours", source: "Aptiverse Task", match: "Relevant to your Full-Stack PERN Developer roadmap." },
  { id: "DEMO-42", repo: "community / developer-toolkit", title: "Improve keyboard accessibility in modal dialogs", level: "Beginner", kind: "Accessibility", tags: ["JavaScript", "React", "Good First Issue"], hours: "Open", source: "External Issue — Demo" },
  { id: "APT-112", repo: "aptiverse / api-service", title: "Implement pagination for resource API", level: "Intermediate", kind: "Backend", tags: ["Node.js", "Express.js", "PostgreSQL"], hours: "3–5 hours", source: "Aptiverse Task" },
  { id: "DEMO-87", repo: "community / documentation-kit", title: "Improve getting-started documentation", level: "Beginner", kind: "Documentation", tags: ["Markdown", "Git", "Good First Issue"], hours: "Open", source: "External Issue — Demo" },
  { id: "APT-116", repo: "aptiverse / learning-platform", title: "Add unit tests for learning progress calculation", level: "Intermediate", kind: "Testing", tags: ["TypeScript", "Vitest"], hours: "2–4 hours", source: "Aptiverse Task" },
  { id: "APT-120", repo: "aptiverse / database", title: "Optimize resource search queries", level: "Advanced", kind: "Performance", tags: ["PostgreSQL", "Prisma", "SQL"], hours: "5–8 hours", source: "Aptiverse Task" },
  { id: "DEMO-63", repo: "community / ui-components", title: "Fix responsive navigation overflow", level: "Beginner", kind: "Bug Fix", tags: ["CSS", "React", "Help Wanted"], hours: "Open", source: "External Issue — Demo" },
];
export const levelTone = (level: Task["level"]) =>
  level === "Beginner" ? "bg-success-soft text-success-strong"
  : level === "Intermediate" ? "bg-pill text-accent-purple"
  : "bg-error-soft text-error-strong";
