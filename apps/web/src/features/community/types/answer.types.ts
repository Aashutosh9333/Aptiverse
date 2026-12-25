import type { Author, CodeSnippet } from "../shared/types/community.types";
import type { Reply } from "./reply.types";
export interface Answer {
  id: string; author: Author; ago: string; createdAt: string;
  upvotes: number; myVote: 1 | -1 | 0; badge?: string; kind: string;
  body: string[]; rawBody: string; code?: CodeSnippet; replies: Reply[];
  removed?: boolean; edited?: boolean; accepted: boolean;
}
export type AnswerSort = "helpful" | "newest" | "oldest";
export type AnswerFilter = "all" | "answers" | "accepted";
