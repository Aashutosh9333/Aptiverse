"use client";
import { currentUser, useMockStore } from "@/lib/mock/store";

/** Dashboard live state: dual-mode mock store (syncs to API when signed in) + current demo user. */
export function usePersonalDashboard() {
  const store = useMockStore();
  const me = currentUser(store);
  return { store, me };
}
