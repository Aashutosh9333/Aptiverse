"use client";
import { useMemo, useState } from "react";
import { useOperationsStore } from "../store/operations-ui.store";

export function useAuditLogs() {
  const audit = useOperationsStore((s) => s.audit);
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("All");
  const filtered = useMemo(() => audit.filter((e) =>
    (outcome === "All" || e.outcome === outcome) &&
    (`${e.id} ${e.actor} ${e.action} ${e.target} ${e.detail}`.toLowerCase().includes(query.toLowerCase())),
  ), [audit, query, outcome]);
  return { entries: filtered, total: audit.length, query, setQuery, outcome, setOutcome };
}
