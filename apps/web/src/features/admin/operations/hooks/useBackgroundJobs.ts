"use client";
import { useMemo, useState } from "react";
import { useOperationsStore } from "../store/operations-ui.store";

export function useBackgroundJobs() {
  const jobs = useOperationsStore((s) => s.jobs);
  const [status, setStatus] = useState("All");
  const filtered = useMemo(() => jobs.filter((j) => status === "All" || j.status === status), [jobs, status]);
  return {
    jobs: filtered, status, setStatus,
    counts: {
      queued: 18, running: 4, completed: 1248,
      failed: jobs.filter((j) => j.status === "Failed").length,
    },
  };
}
