"use client";
import { useMockStore } from "@/lib/mock/store";
import { useParams } from "next/navigation";
import { useState } from "react";
import { acceptanceCriteria } from "../data/task.mock";

/**
 * P09 Task Brief state: route task id, mock-store claim journey
 * (claim wiring + duplicate-claim message), submit drawer visibility,
 * save-for-later toggle and the acceptance-criteria self-check counter.
 */
export function useTaskBrief() {
  const params = useParams();
  const taskId = String(params.taskId ?? "apt-104").toUpperCase();
  const [tab, setTab] = useState("Overview");
  const store = useMockStore();
  const mySubmission = store.submissions.find(
    (x) => x.taskId === taskId && x.contributorId === store.currentUserId,
  );
  const claimed = Boolean(mySubmission);
  const [claimMsg, setClaimMsg] = useState("");
  const [submitOpen, setSubmitOpen] = useState(false);
  const doClaim = () => {
    const r = store.claimTask(taskId);
    setClaimMsg(r.ok ? "Task claimed in demo state." : (r.reason ?? ""));
  };
  const [saved, setSaved] = useState(false);
  const [checks, setChecks] = useState<boolean[]>(acceptanceCriteria.map(() => false));
  const done = checks.filter(Boolean).length;
  const toggleCheck = (i: number) =>
    setChecks(checks.map((v, j) => (j === i ? !v : v)));

  return {
    taskId, tab, setTab, mySubmission, claimed, claimMsg, doClaim,
    submitOpen, setSubmitOpen, saved, setSaved, checks, done, toggleCheck,
  };
}
