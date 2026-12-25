"use client";
import { useCommunityActions, useThreadData } from "./useCommunity";
/**
 * Vote/bookmark state for the open thread or one of its posts, read from
 * the query cache (myVote/bookmarked) — never from local demo state.
 * Pass the current myVote when the caller already has the view model.
 */
export function useContributionVote(
  id: string, kind: "thread" | "post" = "post",
  current?: { myVote: 1 | -1 | 0; bookmarked?: boolean },
) {
  const { discussion, answers } = useThreadData();
  const actions = useCommunityActions();
  let myVote: 1 | -1 | 0 = current?.myVote ?? 0;
  let bookmarked = current?.bookmarked ?? false;
  if (!current) {
    if (kind === "thread" && discussion?.id === id) {
      myVote = discussion.myVote; bookmarked = discussion.bookmarked;
    } else {
      const find = (list: typeof answers): boolean => {
        for (const a of list) {
          if (a.id === id) { myVote = a.myVote; return true; }
          const walk = (replies: typeof a.replies): boolean => {
            for (const r of replies) {
              if (r.id === id) { myVote = r.myVote; return true; }
              if (walk(r.children)) return true;
            }
            return false;
          };
          if (walk(a.replies)) return true;
        }
        return false;
      };
      find(answers);
    }
  }
  return {
    voted: myVote === 1, downvoted: myVote === -1, myVote, bookmarked,
    vote: () => kind === "thread"
      ? actions.voteThread({ id, myVote }, 1)
      : actions.votePost({ id, myVote }, 1),
    downvote: () => kind === "thread"
      ? actions.voteThread({ id, myVote }, -1)
      : actions.votePost({ id, myVote }, -1),
    bookmark: () => actions.toggleBookmark({ id, bookmarked }),
  };
}
