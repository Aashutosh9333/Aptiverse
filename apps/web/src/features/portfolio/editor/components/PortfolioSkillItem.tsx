"use client";
import { X } from "lucide-react";
import type { EditorSkill } from "../types/portfolio.types";

// Skill chip with the 3-level verification label always visible:
// 1 Self-reported · 2 Learning-backed · 3 Verified evidence.
export function verificationBadge(level: number): string {
  if (level === 3) return "Verified evidence";
  if (level === 2) return "Learning-backed";
  return "Self-reported";
}

export function PortfolioSkillItem({
  skill,
  variant = "editor",
  onRemove,
}: {
  skill: EditorSkill | string;
  variant?: "editor" | "preview";
  onRemove?: (id: string) => void;
}) {
  const name = typeof skill === "string" ? skill : skill.name;
  const level = typeof skill === "string" ? 1 : skill.verification.level;
  const evidenceCount =
    typeof skill === "string" ? 0 : skill.verification.evidenceCount;
  const label = `${name} · ${verificationBadge(level)}${level === 3 && evidenceCount ? ` (${evidenceCount})` : ""}`;
  if (variant === "preview") {
    return (
      <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">
        {label}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 rounded-full bg-pill px-3 py-1.5 text-sm font-medium text-primary-strong">
      {label}
      {typeof skill !== "string" && onRemove ? (
        <button aria-label={`Remove ${name}`} onClick={() => onRemove(skill.id)}>
          <X size={13} />
        </button>
      ) : null}
    </span>
  );
}
