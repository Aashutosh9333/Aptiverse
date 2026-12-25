import type { LucideIcon } from "lucide-react";
export interface Course {
  code: string; title: string; category: string; desc: string; level: string;
  meta: string; enrolled?: number; tone: string;
}
export interface LearningPath {
  badges: string[]; title: string; desc: string; level: string; meta: string;
}
export interface ContinueItem {
  code: string; title: string; sub: string; pct: number; meta: string; cta: string; href: string;
}
export interface CatalogueStat { label: string; value: string; sub: string; icon: LucideIcon }
