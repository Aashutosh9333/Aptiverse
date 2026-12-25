"use client";
import { useState } from "react";
/** Saved-search alerts dialog state (local; backend alerts later). */
export function useSavedSearches() {
  const [alerts, setAlerts] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const saveAlert = (query: string) => {
    if (query.trim() && !alerts.includes(query.trim())) setAlerts([...alerts, query.trim()]);
    setOpen(false);
  };
  return { alerts, open, setOpen, saveAlert };
}
