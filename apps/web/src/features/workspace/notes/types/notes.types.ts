import type { LucideIcon } from "lucide-react";
export interface Note { title: string; excerpt: string; when: string; pinned?: boolean; tags?: string[] }
export type EditorMode = "Rich Text" | "Markdown" | "Preview";
export type WorkspacePane = "notebooks" | "notes" | "editor";
export type QuickNavItem = readonly [string, string, LucideIcon];
