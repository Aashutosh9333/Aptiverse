"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { progressApi } from "../services/progress.api";
import type { SkillProgress } from "../types/progress.types";

/** Real exposure-vs-verified skills from /analytics/me/skills. */
export function useSkillProgress(enabled: boolean) {
  const [selected, setSelected] = useState<SkillProgress | null>(null);
  const query = useQuery({
    queryKey: ["analytics-skills"],
    queryFn: ({ signal }) => progressApi.skills(signal),
    enabled,
  });
  const skills: SkillProgress[] = useMemo(
    () =>
      (query.data?.items ?? []).map((s) => ({
        name: s.name,
        pct: s.coveragePct,
        topics: `${s.exposureTasks}/${s.totalTasks} tasks`,
        evidence: s.evidence,
        exposureTasks: s.exposureTasks,
        totalTasks: s.totalTasks,
        verified: s.verified,
        savedResources: s.savedResources,
      })),
    [query.data],
  );
  const totalEvidence = useMemo(
    () => skills.reduce((a, s) => a + s.evidence, 0),
    [skills],
  );
  return { skills, selected, setSelected, totalEvidence, error: query.error };
}
