"use client";
import { useMemo, useState } from "react";
import { useOperationsStore } from "../store/operations-ui.store";

export function useModerationQueue() {
  const cases = useOperationsStore((s) => s.cases);
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => cases.filter((c) =>
    (priority === "All" || c.priority === priority) &&
    (status === "All" || c.status === status) &&
    (`${c.id} ${c.title} ${c.category}`.toLowerCase().includes(query.toLowerCase())),
  ), [cases, priority, status, query]);
  const open = cases.filter((c) => c.status === "Awaiting review" || c.status === "In investigation");
  return {
    cases: filtered, priority, setPriority, status, setStatus, query, setQuery,
    counts: {
      open: open.length,
      high: open.filter((c) => c.priority === "High").length,
      medium: open.filter((c) => c.priority === "Medium").length,
      low: open.filter((c) => c.priority === "Low").length,
    },
  };
}
