"use client";
import { useMemo, useState } from "react";
import { useOperationsStore } from "../store/operations-ui.store";

export function useFeatureFlags() {
  const flags = useOperationsStore((s) => s.flags);
  const [query, setQuery] = useState("");
  const [env, setEnv] = useState("All");
  const filtered = useMemo(() => flags.filter((f) =>
    (env === "All" || f.environment === env) &&
    (`${f.key} ${f.name}`.toLowerCase().includes(query.toLowerCase())),
  ), [flags, query, env]);
  return { flags: filtered, query, setQuery, env, setEnv };
}
