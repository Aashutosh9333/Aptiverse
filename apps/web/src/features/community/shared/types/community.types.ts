export type DiscussionMode = "question" | "discussion" | "article" | "showcase" | "code-feedback" | "resource";
export type QuestionStatus = "unanswered" | "answered" | "solved" | "locked" | "removed";
export interface Author {
  id: string; name: string; initials: string; role: string;
  handle?: string | null;
  memberSince?: string; discussions?: number; acceptedAnswers?: number;
  bio?: string; topics?: string[];
  /** Community reputation (B12) — distinct from learning progress (B01),
   *  verified skill evidence (B03) and portfolio (B04); never merge. */
  communityReputation?: number;
}
export interface CodeSnippet { language: string; code: string; filename?: string; }
export const MODE_LABELS: Record<DiscussionMode, string> = {
  question: "Technical Question", discussion: "Engineering Discussion", article: "Technical Article",
  showcase: "Project Showcase", "code-feedback": "Code Feedback", resource: "Resource Sharing",
};
