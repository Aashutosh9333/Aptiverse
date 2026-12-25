"use client";
import { useCommunityStore } from "../../store/community-ui.store";
import { inputCls } from "../../shared/components/community-ui";
import type { AnswerSort as Sort } from "../../types/answer.types";
export function AnswerSort() {
  const sort = useCommunityStore((s) => s.sort);
  const set = useCommunityStore((s) => s.set);
  return (
    <label className="flex items-center gap-2 text-sm text-muted">Sort:
      <select value={sort} onChange={(e) => set({ sort: e.target.value as Sort })} className={`${inputCls} w-auto py-1.5`} aria-label="Sort answers">
        <option value="helpful">Most Helpful</option><option value="newest">Newest</option><option value="oldest">Oldest</option>
      </select>
    </label>
  );
}
