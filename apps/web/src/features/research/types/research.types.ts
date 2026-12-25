export type ReadingStatus = "unread" | "reading" | "completed";
export type ResearchTab = "library" | "discover" | "queue" | "collections" | "notes" | "citations" | "shared";
export type SmartFilter = "all" | "recent" | "unread" | "queue" | "reading" | "completed" | "favorites" | "archived";
export type CitationStyle = "APA" | "MLA" | "IEEE" | "BibTeX";
export type ImportMethod = "pdf" | "doi" | "arxiv" | "url" | "bibtex" | "ris" | "manual";
export type CollectionVisibility = "personal" | "shared";
export type MemberRole = "owner" | "editor" | "viewer";

export interface PaperIdentifier { kind: "arXiv" | "DOI" | "URL" | "Venue"; label: string; url: string; }
export interface ResearchPaper {
  id: string; title: string; authors: string[]; year: number; venue: string;
  type: string; identifier: PaperIdentifier; field: string; tags: string[];
  status: ReadingStatus; progress: number; annotations: number; favorite: boolean;
  archived: boolean; pdfAvailable: boolean; abstract: string; addedAt: string;
  collectionIds: string[]; queuePriority: number | null; queueTarget: string | null;
  citedBy: number; references: string[]; source: "library" | "discovery";
  provider?: string;
}
export interface CollectionMember { id: string; name: string; email: string; role: MemberRole; }
export interface ResearchCollection {
  id: string; name: string; description: string; visibility: CollectionVisibility;
  parentId: string | null; declaredCount: number; members: CollectionMember[];
}
export interface ResearchNote { id: string; paperId: string; title: string; body: string; updatedAt: string; }
export interface PaperDraft {
  title: string; authors: string; year: number; venue: string; field: string;
  identifierLabel: string; identifierUrl: string; abstract: string; tags: string;
}
export interface LibraryFilters { status: "all" | ReadingStatus; tag: string; pdfOnly: boolean; }
export type SortMode = "recent" | "title" | "year-desc" | "year-asc" | "progress";
