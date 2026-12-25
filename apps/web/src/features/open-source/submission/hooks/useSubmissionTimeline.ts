"use client";
import { useParams } from "next/navigation";
import { useState } from "react";

/**
 * P10 Submission Timeline state: route submission id, selected tab and
 * the timeline expand/collapse toggle.
 */
export function useSubmissionTimeline() {
  const params = useParams();
  const submissionId = String(params.submissionId ?? "sub-1042").toUpperCase();
  const [tab, setTab] = useState("Timeline");
  const [expanded, setExpanded] = useState(true);

  return { submissionId, tab, setTab, expanded, setExpanded };
}
