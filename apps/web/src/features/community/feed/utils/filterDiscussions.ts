import type { AdvancedFilters, Discussion } from "../types/discussion.types";
/** Client-side refinement of loaded feed pages for filters the API
 *  contract does not expose. Tab/type/category/tag/search are server-side. */
export function filterDiscussions(list: Discussion[], advanced: AdvancedFilters): Discussion[] {
  const maxAge = { all: Infinity, today: 1440, week: 10080, month: 43200 }[advanced.timeRange];
  return list.filter((d) => {
    if (advanced.status !== "all" && d.status !== advanced.status) return false;
    if (d.replies < advanced.minReplies) return false;
    if (advanced.pinnedOnly && !d.pinned) return false;
    if (d.createdMinutesAgo > maxAge) return false;
    return true;
  });
}
