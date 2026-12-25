import type { Author, CodeSnippet, DiscussionMode, QuestionStatus } from "../shared/types/community.types";
import type { ThreadPermissions } from "../services/community.api";
export type { Author, CodeSnippet, DiscussionMode, QuestionStatus };
export interface RelatedLearning { title: string; lesson: string; path: string; }
/** View model adapted from the API ThreadDetail (see community.adapters). */
export interface DiscussionThread {
  id: string; slug: string; code: string; mode: DiscussionMode; status: QuestionStatus;
  rawStatus: string;
  title: string; community: string; categorySlug: string;
  tags: string[]; tagSlugs: string[]; author: Author;
  askedAgo: string; activeAgo: string; createdLabel: string;
  views: number; upvotes: number; myVote: 1 | -1 | 0;
  bookmarked: boolean; subscribedLevel: string | null;
  acceptedPostId: string | null; answerCount: number; commentCount: number;
  body: string[]; rawBody: string;
  bulletsTitle?: string; bullets?: string[]; expectedOutcome?: string;
  codeSnippet?: CodeSnippet; meta: [string, string][]; relatedLearning?: RelatedLearning;
  articleSections?: { heading: string; body: string[] }[];
  showcase?: { project: string; projectId?: string | null; stack: string[] };
  resources?: { title: string; kind: string; source: string; href: string }[];
  locked: boolean; removed: boolean; pinned: boolean;
  permissions: ThreadPermissions;
}
export interface Participant { author: Author; contributions: number; }
