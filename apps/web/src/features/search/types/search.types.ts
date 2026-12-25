import type { SearchResultItem, SearchResultType } from "@aptiverse/types";

export type { SearchResultItem, SearchResultType };

export type SearchKind =
  | "Learning Paths"
  | "Lessons"
  | "Resources"
  | "Contributions"
  | "My Notes"
  | "Projects"
  | "Profiles"
  | "Jobs"
  | "Help";
export type SearchTab = SearchKind | "All";

export const KIND_TO_TYPE: Record<SearchKind, SearchResultType> = {
  "Learning Paths": "learning_path",
  Lessons: "topic",
  Resources: "resource",
  Contributions: "task",
  "My Notes": "note",
  Projects: "project",
  Profiles: "profile",
  Jobs: "job",
  Help: "help_article",
};
export const TYPE_TO_KIND: Record<SearchResultType, SearchKind> = {
  learning_path: "Learning Paths",
  topic: "Lessons",
  resource: "Resources",
  task: "Contributions",
  note: "My Notes",
  project: "Projects",
  profile: "Profiles",
  job: "Jobs",
  help_article: "Help",
};
export const ACTION_BY_TYPE: Record<SearchResultType, string> = {
  learning_path: "View Path",
  topic: "Open Lesson",
  resource: "Open Resource",
  task: "View Task",
  note: "Open Note",
  project: "Open Project",
  profile: "View Profile",
  job: "View Job",
  help_article: "Read Article",
};

/** UI view-model derived 1:1 from the API result (no invented fields). */
export interface SearchResult {
  id: string;
  type: SearchResultType;
  kind: SearchKind;
  title: string;
  desc: string;
  meta: string[];
  action: string;
  href: string;
  tech: string[];
  level?: string;
  source: string;
  saved: boolean;
  enrolled: boolean;
}

export function toSearchResult(item: SearchResultItem): SearchResult {
  return {
    id: `${item.type}:${item.id}`,
    type: item.type,
    kind: TYPE_TO_KIND[item.type],
    title: item.title,
    desc: item.snippet || item.description,
    meta: item.meta,
    action: ACTION_BY_TYPE[item.type],
    href: item.href,
    tech: item.tech,
    level: item.level ?? undefined,
    source: item.source,
    saved: item.saved,
    enrolled: item.enrolled,
  };
}

export interface SearchFilters {
  kinds: string[];
  levels: string[];
  techs: string[];
  sources: string[];
  date: string;
  personal: string[];
}

export interface SearchCategories {
  types: { type: SearchResultType; count: number }[];
  techs: string[];
  levels: string[];
  sources: string[];
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  lastSearchedAt: string;
}

export interface SearchSuggestions {
  suggestions: { type: SearchResultType; title: string; href: string }[];
  history: SearchHistoryItem[];
  trending: { query: string; count: number }[];
}
