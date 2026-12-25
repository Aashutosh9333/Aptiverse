// Badge tone per resource type (P07 design tokens).
export const typeTone = (type: string) =>
  type.includes("Documentation") ? "bg-pill text-primary-strong"
  : type.includes("Course") ? "bg-success-soft text-success-strong"
  : type.includes("Repository") ? "bg-surface-subtle text-muted"
  : type.includes("Book") ? "bg-warning-soft text-warning-strong"
  : "bg-pill text-accent-purple";
