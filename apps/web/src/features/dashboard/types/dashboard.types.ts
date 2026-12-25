import type { LucideIcon } from "lucide-react";
export interface DashboardStat { label: string; value: string; sub: string; chip: string; icon: LucideIcon; tone: string }
export interface PlanTask { t: string; done: boolean }
export interface DashboardProject { name: string; tags: string[]; status: string; pct: number; updated: string }
export interface Deadline { d: string; t: string; s: string }
export interface QuickLink { label: string; href: string; icon: LucideIcon }
