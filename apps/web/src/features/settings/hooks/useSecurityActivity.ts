"use client";
import { useState } from "react";
import { useSettingsStore } from "../store/settings-ui.store";
import type { SecurityEventKind } from "../types/session.types";
export function useSecurityActivity() {
  const events = useSettingsStore((s) => s.events);
  const [filter, setFilter] = useState<SecurityEventKind | "all">("all");
  return { events: filter === "all" ? events : events.filter((e) => e.kind === filter), filter, setFilter };
}
